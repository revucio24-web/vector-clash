export interface BlueprintSection {
  id: string;
  label: string;
  filename: string;
  summary: string;
  code: string;
}

export const GODOT_BLUEPRINTS: BlueprintSection[] = [
  {
    id: 'arch',
    label: '1. Architektur',
    filename: 'res://PROJECT_STRUCTURE.txt',
    summary:
      'Modulare Godot 4.3 Ordnerstruktur für ein 2.5D/3D-Strichmännchen-Kampfspiel (60Hz Physics-Tick, saubere Trennung von Core-Combat, Rig, Physik & VFX).',
    code: `res://
├── project.godot
├── addons/
├── assets/
│   ├── characters/
│   │   ├── brawler/
│   │   │   ├── stickman_brawler.glb       # Export aus Blender (IK/FK + Smear-Bones)
│   │   │   └── brawler_moveset.tres       # Frame-Data Resource
│   │   └── hacker/
│   │       ├── stickman_hacker.glb        # Dunkler Kern + cyan Outline-Slot
│   │       └── hacker_moveset.tres
│   ├── arena/
│   │   ├── studio_desk_arena.glb
│   │   └── props/ (glass_wall.tscn, crate.tscn, steel_pipe.tscn, ui_desk.tscn)
│   └── audio/ (hit_light.wav, hit_heavy.wav, clash.wav, shatter.wav, glitch.wav)
├── core/
│   ├── combat/
│   │   ├── combat_state_machine.gd        # State Machine + Cancel Windows + Input Buffer
│   │   ├── move_frame_data.gd             # Resource: Startup / Active / Recovery / Hitstop
│   │   ├── hitbox_3d.gd                   # Reines Angriffs-Volumen
│   │   ├── hurtbox_3d.gd                  # Reines Trefferflächen-Volumen
│   │   └── clash_manager.gd               # Globale Hitstop- & Clash-Koordination
│   ├── physics/
│   │   ├── active_ragdoll_controller.gd   # PhysicalBone3D + PD-Aufrichtungs-Springs
│   │   └── destructible_prop.gd           # RigidBody3D + Bruch-Fragmente + Werfbar
│   └── input/
│       └── input_buffer.gd                # 6–8 Frame FIFO-Queue
├── entities/
│   ├── fighters/
│   │   ├── fighter_base.tscn
│   │   ├── fighter_controller.gd          # 2.5D CharacterBody3D + Z-Lock
│   │   ├── mobility_component.gd          # Slide, Wall-Slide, Wall-Jump, Ledge-Mantle
│   │   └── archetypes/
│   │       ├── brawler_abilities.gd       # Grapple-Slam, Supernova Finisher
│   │       └── hacker_abilities.gd        # Select-Box-Trap, Cursor-Blade, Teleport-Dash
│   └── effects/
│       ├── selection_box_trap.tscn
│       └── hit_spark_burst.tscn
├── shaders/
│   ├── outline_glow.gdshader              # Emissive Inverted-Hull Outline
│   ├── smear_trail.gdshader               # Animierter Bewegungsschlieren-Shader
│   └── hit_spark.gdshader                 # Harte Fortnite-lesbare Treffer-Funken
└── ui/
    ├── hud.tscn                           # Trailing Ghost-HP, Meter, Timer, Round Pips
    └── training_overlay.tscn              # Frame-Data-Anzeige & Hitbox-Debug`,
  },
  {
    id: 'combat',
    label: '2. Combat & Mobility',
    filename: 'res://core/combat/combat_state_machine.gd',
    summary:
      'Vollständiger GDScript-Kern für Frame-Data (Startup/Active/Recovery), 7-Frame Input-Buffer, Cancel-Windows, Hitstop, Clash, Parry sowie Slide/Wall-Jump/Mantle.',
    code: `# --- res://core/combat/move_frame_data.gd ---
class_name MoveFrameData
extends Resource

@export var move_name: StringName = &"light_1"
@export var startup_frames: int = 4
@export var active_frames: int = 4
@export var recovery_frames: int = 9
@export var hitstop_frames: int = 3
@export var damage: float = 8.0
@export var knockback: Vector2 = Vector2(6.5, 2.0)
@export var triggers_ragdoll: bool = false
@export var cancel_into: Array[StringName] = [&"light_2", &"heavy", &"dash", &"special"]

# --- res://core/combat/combat_state_machine.gd ---
class_name CombatStateMachine
extends Node

const BUFFER_FRAMES := 7
const PARRY_WINDOW := 8

@export var fighter: CharacterBody3D
@export var hitbox: Hitbox3D
@export var hurtbox: Hurtbox3D
@export var ragdoll: ActiveRagdollController

var state: StringName = &"idle"
var state_frame: int = 0
var active_move: MoveFrameData = null
var hit_connected: bool = false
var _buffer: Array[Dictionary] = [] # [{ "action": &"light", "ttl": 7 }]

func push_input(action: StringName) -> void:
    _buffer.append({ "action": action, "ttl": BUFFER_FRAMES })

func consume(action: StringName) -> bool:
    for i in _buffer.size():
        if _buffer[i].action == action:
            _buffer.remove_at(i)
            return true
    return false

func _physics_process(delta: float) -> void:
    if ClashManager.hitstop_frames > 0:
        return # Globale Simulation einfrieren (Rendering + Camera Shake laufen weiter!)

    state_frame += 1
    for i in range(_buffer.size() - 1, -1, -1):
        _buffer[i].ttl -= 1
        if _buffer[i].ttl <= 0:
            _buffer.remove_at(i)

    if active_move:
        _tick_attack(delta)
    else:
        _tick_neutral()

func _tick_attack(_delta: float) -> void:
    var in_active := (
        state_frame >= active_move.startup_frames
        and state_frame < active_move.startup_frames + active_move.active_frames
    )
    hitbox.set_active(in_active, active_move)

    var can_cancel := hit_connected or state_frame >= active_move.startup_frames + active_move.active_frames
    if can_cancel:
        for next_action in active_move.cancel_into:
            if consume(next_action):
                start_move(next_action)
                return

    if state_frame >= active_move.startup_frames + active_move.active_frames + active_move.recovery_frames:
        hitbox.set_active(false, null)
        active_move = null
        state = &"idle"
        state_frame = 0

func on_hurt(attacker: FighterController, move: MoveFrameData) -> void:
    # Clash-Check: Treffen zwei aktive Hitboxen gleichzeitig aufeinander?
    if active_move and hitbox.is_active and attacker.csm.hitbox.is_active:
        ClashManager.trigger_clash(fighter, attacker)
        return

    # Parry-Fenster in den ersten 8 Frames des Blocks
    if state == &"block" and state_frame <= PARRY_WINDOW:
        ClashManager.trigger_hitstop(6)
        state = &"parry"
        state_frame = 0
        attacker.enter_hitstun(18)
        return

    ClashManager.trigger_hitstop(move.hitstop_frames)
    var dir := signf(fighter.global_position.x - attacker.global_position.x)
    fighter.velocity = Vector3(dir * move.knockback.x, move.knockback.y, 0.0)
    if move.triggers_ragdoll:
        ragdoll.activate_knockback(Vector3(dir * move.knockback.x, move.knockback.y, 0.0))
        state = &"knockback"
    else:
        state = &"hitstun"
    state_frame = 0

# --- res://entities/fighters/mobility_component.gd ---
extends Node
class_name MobilityComponent

@export var body: CharacterBody3D
@export var ledge_ray_high: RayCast3D
@export var ledge_ray_low: RayCast3D

const SLIDE_SPEED := 13.5
const WALL_JUMP_IMPULSE := Vector2(10.8, 13.2)

func try_wall_jump() -> bool:
    if not body.is_on_floor() and body.is_on_wall():
        var n := body.get_wall_normal()
        body.velocity.x = n.x * WALL_JUMP_IMPULSE.x
        body.velocity.y = WALL_JUMP_IMPULSE.y
        return true
    return false

func try_mantle() -> bool:
    # High Ray frei, Low Ray trifft Plattformkante -> Hochziehen (Mantling)
    if not body.is_on_floor() and ledge_ray_low.is_colliding() and not ledge_ray_high.is_colliding():
        var target := ledge_ray_low.get_collision_point() + Vector3(body.facing * 0.45, 1.0, 0.0)
        var tw := body.create_tween().set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_OUT)
        tw.tween_property(body, "global_position", target, 0.16)
        return true
    return false

# --- res://core/combat/hitbox_3d.gd & hurtbox_3d.gd ---
# Layer 4 = Hitbox (Area3D), Layer 5 = Hurtbox (Area3D)
# Hitbox.monitoring = true nur während Active-Frames; Hurtbox.monitorable = true außer Invuln.`,
  },
  {
    id: 'physics',
    label: '3. Active Ragdoll & Props',
    filename: 'res://core/physics/active_ragdoll_controller.gd',
    summary:
      'PhysicalBone3D Active-Ragdoll mit PD-Federkräften für Aufprall, Wandabprall & dynamisches Aufrichten sowie greifbare, werfbare & zerstörbare Arena-Objekte.',
    code: `# --- res://core/physics/active_ragdoll_controller.gd ---
class_name ActiveRagdollController
extends Node

@export var skeleton: Skeleton3D
@export var sim_root: Node3D
@export var spring_stiffness: float = 160.0
@export var spring_damping: float = 22.0

var blend_weight: float = 0.0
var is_knockback: bool = false
var _bones: Array[PhysicalBone3D] = []

func _ready() -> void:
    for child in skeleton.get_children():
        if child is PhysicalBone3D:
            _bones.append(child)
    skeleton.physical_bones_stop_simulation()

func activate_knockback(impulse: Vector3) -> void:
    is_knockback = true
    blend_weight = 1.0
    skeleton.physical_bones_start_simulation()
    for b in _bones:
        b.linear_velocity = impulse * randf_range(0.85, 1.15)
        b.angular_velocity = Vector3(0, 0, -signf(impulse.x) * randf_range(6.0, 12.0))
    # Automatisches Aufrichten per PD-Torque nach 0.45s
    get_tree().create_timer(0.45).timeout.connect(recover_upright)

func recover_upright() -> void:
    is_knockback = false

func _physics_process(delta: float) -> void:
    if not is_knockback and blend_weight > 0.01:
        blend_weight = maxf(0.0, blend_weight - delta * 2.8)
        for b in _bones:
            # PD-Style Drehfeder Richtung Ziel-Transform aus dem Animations-Skeleton
            var target_basis := skeleton.get_bone_global_pose(b.get_bone_id()).basis
            var err := (target_basis * b.global_transform.basis.inverse()).get_euler()
            var torque := err * spring_stiffness - b.angular_velocity * spring_damping
            b.apply_torque(torque)
        if blend_weight <= 0.01:
            skeleton.physical_bones_stop_simulation()

# --- res://core/physics/destructible_prop.gd ---
class_name DestructibleProp
extends RigidBody3D

@export var max_hp: float = 20.0
@export var shard_scene: PackedScene     # z.B. 10-16 Glas-/Holzscherben (RigidBody3D)
@export var is_throwable: bool = true

var hp: float
var held_by: Node3D = null
var thrown_by: Node3D = null

func _ready() -> void:
    hp = max_hp
    axis_lock_linear_z = true # 2.5D-Ebene fixieren
    contact_monitor = true
    max_contacts_reported = 4
    body_entered.connect(_on_impact)

func take_damage(amount: float, impulse: Vector3) -> void:
    hp -= amount
    apply_central_impulse(impulse)
    if hp <= 0.0:
        shatter(impulse.normalized())

func shatter(dir: Vector3) -> void:
    if shard_scene:
        for i in 12:
            var shard := shard_scene.instantiate() as RigidBody3D
            get_parent().add_child(shard)
            shard.global_position = global_position + Vector3(randf_range(-0.3, 0.3), randf_range(0.0, 0.8), 0)
            shard.apply_central_impulse(dir * randf_range(4, 9) + Vector3(0, randf_range(2, 6), randf_range(-2, 2)))
    queue_free()

func _on_impact(body: Node) -> void:
    if thrown_by and body != thrown_by and body is FighterController:
        body.csm.on_hurt(thrown_by, thrown_by.prop_throw_move)
        shatter(linear_velocity.normalized())`,
  },
  {
    id: 'shaders',
    label: '4. Shaders & VFX',
    filename: 'res://shaders/outline_glow.gdshader',
    summary:
      'Inverted-Hull Emissive-Outline (Alan Becker Hacker-Cyan / Brawler-Amber), dynamischer Smear-Arc Trail-Shader und knalliger Hit-Spark Shader.',
    code: `// --- res://shaders/outline_glow.gdshader (Next Pass Material) ---
shader_type spatial;
render_mode cull_front, unshaded, shadows_disabled;

uniform vec4 outline_color : source_color = vec4(0.0, 0.90, 1.0, 1.0);
uniform float thickness : hint_range(0.005, 0.08) = 0.028;
uniform float glow_intensity : hint_range(1.0, 6.0) = 2.6;

void vertex() {
    VERTEX += NORMAL * thickness;
}

void fragment() {
    ALBEDO = outline_color.rgb * glow_intensity;
    EMISSION = outline_color.rgb * glow_intensity;
}

// --- res://shaders/smear_trail.gdshader (Bewegungsschlieren) ---
shader_type spatial;
render_mode blend_add, unshaded, cull_disabled, depth_draw_never;

uniform vec4 smear_color : source_color = vec4(1.0, 0.48, 0.1, 1.0);
uniform float opacity : hint_range(0.0, 1.0) = 0.9;

void fragment() {
    float arc_fade = smoothstep(0.0, 0.35, UV.x) * (1.0 - smoothstep(0.65, 1.0, UV.x));
    float rad_fade = smoothstep(0.0, 0.45, UV.y) * smoothstep(1.0, 0.72, UV.y);
    float tip_white = smoothstep(0.45, 0.92, UV.x);
    vec3 col = mix(smear_color.rgb, vec3(1.0), tip_white * 0.65);
    ALBEDO = col * 2.2;
    ALPHA = arc_fade * rad_fade * opacity;
}

// --- res://shaders/hit_spark.gdshader (Fortnite-lesbare Funken) ---
shader_type spatial;
render_mode blend_add, unshaded, cull_disabled;

uniform vec4 core_color : source_color = vec4(1.0, 0.95, 0.6, 1.0);
uniform vec4 rim_color : source_color = vec4(0.0, 0.9, 1.0, 1.0);
uniform float life_ratio : hint_range(0.0, 1.0) = 0.0;

void fragment() {
    vec2 p = UV * 2.0 - 1.0;
    float star = max(exp(-abs(p.x) * 14.0) * (1.0 - abs(p.y)), exp(-abs(p.y) * 14.0) * (1.0 - abs(p.x)));
    float alpha = clamp(star * (1.0 - life_ratio), 0.0, 1.0);
    ALBEDO = mix(rim_color.rgb, core_color.rgb, smoothstep(0.3, 0.9, star)) * 3.0;
    ALPHA = alpha;
}`,
  },
  {
    id: 'blender',
    label: '5. Blender -> Godot',
    filename: 'BLENDER_RIG_IMPORT_GUIDE.md',
    summary:
      'Schritt-für-Schritt-Pipeline für ein modulares IK/FK-Stickman-Rig in Blender (inkl. Stretch-Bones für Smears, skalierbare Liniendicke & sauberem GLB-Export).',
    code: `1. GEOMETRIE & SKALIERBARE LINIENDICKE (Blender 4.x)
   - Kopf: UV-Sphere (16x16), Radius 0.24m.
   - Gliedmaßen: Separate Kapsel-Meshes (Arme/Beine/Torso) mit sauberen Normalen.
   - Optional: Shape Key "LineThickness" (Alt+S entlang Normalen), um in Godot
     über blend_shape_value dynamisch die Liniendicke zu skalieren (z.B. Hacker-Power-Up).

2. MODULARES IK/FK-ARMATURE (Y-Up Export kompatibel)
   - Root (am Boden Y=0) -> Pelvis -> Spine -> Neck -> Head
   - Arme: Shoulder_L/R -> UpperArm -> LowerArm -> Hand (FK + IK-Targets)
   - Beine: Hip_L/R -> Thigh -> Shin -> Foot -> Heel/Toe Roll
   - Smear-Stretch-Bones:
     * Aktiviere auf UpperArm/LowerArm/Thigh/Shin "Preserve Volume" und einen
       Damped-Track + Stretch-To Constraint zu den IK-Zielen (Limit X/Z Squash-Compensation).
     * Lege zusätzliche "Smear_Arc_Main" und "Weapon_Cursor_Socket" Bones an die rechte Hand.

3. ANIMATIONEN (Action Editor, 60 FPS)
   - Nenne jede Action exakt wie die State-Machine:
     Idle, Run, Slide, WallSlide, WallJump, Mantle, Dash,
     Light1, Light2, Light3, Heavy, AirAttack, Grab, Throw, Block, Parry, Finisher
   - Nutze starke Anticipation-Poses (2–5 Frames vor Impact) und setze die
     Interpolation auf Stepped/Bezier-Snap für das typische Alan-Becker-Tempo!

4. GLB-EXPORT (File -> Export -> glTF 2.0)
   - Format: GLB (Binary)
   - Include: Selected Objects (Armature + Stickman-Meshes)
   - Transform: +Y Up aktiv
   - Animation: Bake All Actions @ 60 FPS, Force Sampling AN,
     Only Deform Bones AN (IK-Control-Bones werden sauber herausgefiltert!)

5. IMPORT IN GODOT 4
   - Ziehe stickman_brawler.glb in res://assets/characters/brawler/.
   - Im Import-Dock:
     * Animation -> FPS = 60
     * Skeleton -> Create Physical Skeleton (für Active Ragdoll)
     * Material -> Next Pass = outline_glow.gdshader Material zuweisen.
   - Binde Hitbox3D per BoneAttachment3D an "Hand_R" / "Foot_R" / "Weapon_Cursor_Socket".`,
  },
];
