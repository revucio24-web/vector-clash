import { BlueprintSection } from './godotBlueprints';

export const UNREAL_BLUEPRINTS: BlueprintSection[] = [
  {
    id: 'ue_arch',
    label: '1. UE5 Architektur',
    filename: 'Source/VectorClash/PROJECT_LAYOUT.txt',
    summary:
      'Vollständige Unreal Engine 5.4 Ordnerstruktur für Single-Player Campaign (50+ Stufen), 3D/2D-Hybrid-Kämpfer (Control Rig + Paper2D), Chaos Physics & Niagara.',
    code: `VectorClash/
├── VectorClash.uproject
├── Content/
│   ├── Characters/
│   │   ├── 3D_Stickmen/ (Brawler, HackerUI, StormBlade)
│   │   │   ├── SK_Stickman_3D.uasset        # Blender SkeletalMesh + Stretch-Bones
│   │   │   ├── CR_Stickman_IKFK.uasset      # Control Rig (Smear + Line-Thickness)
│   │   │   └── PA_ActiveRagdoll.uasset      # Physics Asset + PD-Springs
│   │   └── 2D_Fighters/ (CrimsonVector, ShadowVector, InkSketch)
│   │       ├── PF_Crimson_Flipbook.uasset   # Paper2D / PaperZD 60FPS Sprites
│   │       └── M_FlatVector_Unlit.uasset    # Gestochen scharfe 2D-Silhouette
│   ├── Environments/
│   │   ├── FloatingIslands/
│   │   │   ├── L_WolkenDojo.umap            # Lumen Sky Atmosphere + Volumetric Clouds
│   │   │   ├── L_SkizzenPlateau.umap        # Paper-Welt mit Post-Process Outlines
│   │   │   ├── L_NeonKlippe.umap            # Cyber-Desk + UI Fenster
│   │   │   ├── L_SturmZitadelle.umap        # Blitz-Skyline & Storm-Niagara
│   │   │   └── L_WeltGipfel.umap            # Apex Boss Sanctuary
│   │   └── Props/
│   │       └── GC_GlassWall.uasset          # Chaos Geometry Collection (zerbricht!)
│   ├── VFX/
│   │   ├── NS_SmearTrail.uasset             # Niagara Ribbon Smear Shader
│   │   ├── NS_LightningKatana.uasset        # Storm Blade Blitze
│   │   ├── NS_ClashShockwave.uasset         # Funken & Radial-Burst
│   │   └── NS_SelectBoxTrap.uasset          # Hacker UI Auswahlrahmen
│   └── Data/
│       ├── DA_CampaignStages.uasset         # 50+ Stufen + Endless Rift Skalierung
│       └── DA_MoveFrameData.uasset          # Startup/Active/Recovery Resources
└── Source/VectorClash/
    ├── Combat/ (CombatStateComponent.h/.cpp, HitboxComponent, ClashSubsystem)
    ├── Progression/ (CampaignSaveGame.h/.cpp, UpgradeSubsystem)
    └── Fighters/ (FighterCharacter.h/.cpp, ActiveRagdollComponent.h/.cpp)`,
  },
  {
    id: 'ue_cpp',
    label: '2. C++ Combat & Buffer',
    filename: 'Source/VectorClash/Combat/CombatStateComponent.cpp',
    summary:
      'Unreal Engine 5 C++ Fighting-Game State Machine mit Fixed 60Hz Frame-Data, 7-Frame Input-Buffer, Cancel-Windows, Hitstop (CustomTimeDilation) & Clash-System.',
    code: `// --- CombatStateComponent.h (Auszug) ---
USTRUCT(BlueprintType)
struct FMoveFrameData {
    GENERATED_BODY()
    UPROPERTY(EditAnywhere) FName MoveName;
    UPROPERTY(EditAnywhere) int32 StartupFrames = 4;
    UPROPERTY(EditAnywhere) int32 ActiveFrames = 4;
    UPROPERTY(EditAnywhere) int32 RecoveryFrames = 9;
    UPROPERTY(EditAnywhere) int32 HitstopFrames = 4;
    UPROPERTY(EditAnywhere) float Damage = 10.f;
    UPROPERTY(EditAnywhere) FVector2D Knockback = {650.f, 280.f};
    UPROPERTY(EditAnywhere) bool bTriggersRagdoll = false;
    UPROPERTY(EditAnywhere) TArray<FName> CancelInto;
};

// --- CombatStateComponent.cpp (60Hz Tick) ---
void UCombatStateComponent::StepCombat60Hz() {
    if (HitstopFrames > 0) {
        HitstopFrames--;
        GetOwner()->CustomTimeDilation = 0.02f; // Freeze-Frame für harten Impact!
        return;
    }
    GetOwner()->CustomTimeDilation = 1.0f;
    StateFrame++;

    // Input-Buffer Lebensdauer (7 Frames)
    for (int32 i = InputBuffer.Num() - 1; i >= 0; --i) {
        if (--InputBuffer[i].FramesLeft <= 0) InputBuffer.RemoveAt(i);
    }

    if (bAttacking) {
        const bool bActive = StateFrame >= CurrentMove.StartupFrames &&
                             StateFrame < CurrentMove.StartupFrames + CurrentMove.ActiveFrames;
        HitboxComp->SetActiveAttack(bActive, CurrentMove);

        // Cancel Window bei Treffer oder ab Ende Active
        if (bHitConnected || StateFrame >= CurrentMove.StartupFrames + CurrentMove.ActiveFrames) {
            for (const FName& Next : CurrentMove.CancelInto) {
                if (ConsumeBufferedAction(Next)) {
                    StartMove(Next);
                    return;
                }
            }
        }
        if (StateFrame >= CurrentMove.StartupFrames + CurrentMove.ActiveFrames + CurrentMove.RecoveryFrames) {
            EndAttack();
        }
    }
}

void UCombatStateComponent::ResolveClash(AFighterCharacter* A, AFighterCharacter* B) {
    A->Combat->HitstopFrames = 7;
    B->Combat->HitstopFrames = 7;
    const FVector Dir = (B->GetActorLocation() - A->GetActorLocation()).GetSafeNormal2D();
    A->LaunchCharacter(-Dir * 950.f + FVector(0, 260.f, 0), true, true);
    B->LaunchCharacter( Dir * 950.f + FVector(0, 260.f, 0), true, true);
    UNiagaraFunctionLibrary::SpawnSystemAtLocation(A->GetWorld(), ClashVFX, (A->GetActorLocation() + B->GetActorLocation()) * 0.5f);
}`,
  },
  {
    id: 'ue_ragdoll',
    label: '3. Control Rig & Chaos',
    filename: 'Source/VectorClash/Fighters/ActiveRagdollComponent.cpp',
    summary:
      'Active Ragdoll via UPhysicalAnimationComponent (PD-Federn & dynamisches Aufrichten) + Chaos Destruction für Glaswände & greifbare Arena-Objekte.',
    code: `// --- ActiveRagdollComponent.cpp ---
void UActiveRagdollComponent::TriggerKnockback(FVector Impulse) {
    FPhysicalAnimationData PhysData;
    PhysData.bIsLocalSimulation = true;
    PhysData.OrientationStrength = 250.f; // Lockeres Mitschwingen im Flug
    PhysData.AngularVelocityStrength = 35.f;
    PhysData.PositionStrength = 80.f;
    PhysAnimComp->ApplyPhysicalAnimationSettingsBelow(TEXT("pelvis"), PhysData, true);
    MeshComp->SetAllBodiesBelowSimulatePhysics(TEXT("pelvis"), true, true);
    MeshComp->AddImpulse(Impulse, TEXT("spine_02"), true);
    BlendTarget = 1.0f;
}

void UActiveRagdollComponent::RecoverUpright(float DeltaTime) {
    BlendCurrent = FMath::FInterpTo(BlendCurrent, 0.f, DeltaTime, 3.8f);
    MeshComp->SetAllBodiesBelowPhysicsBlendWeight(TEXT("pelvis"), BlendCurrent, false, true);
    if (BlendCurrent < 0.05f) {
        MeshComp->SetAllBodiesSimulatePhysics(false);
    }
}

// --- Chaos Destruction Setup (Glaswände & Kisten) ---
// 1. Wand-Mesh im Fracture Mode -> Voronoi Fracture (18 Scherben).
// 2. GeometryCollectionComponent: DamageThreshold = [25, 10, 5]
// 3. Bei Fighter-Hitbox-Overlap: ApplyExternalStrain(HitPoint, Radius=85, Strain=120)
// 4. Für greifbare Props: PhysicsHandleComponent -> Attach -> Release + AddImpulse()`,
  },
  {
    id: 'ue_niagara',
    label: '4. Niagara, Lumen & Hybrid',
    filename: 'Content/VFX/MATERIAL_AND_HYBRID_PIPELINE.md',
    summary:
      'Post-Ready UE5 Look: Lumen + Sky Atmosphere Floating Islands, Outline-Post-Process, Niagara Smear-Ribbons & 3D/2D Hybrid-Pipeline (PaperZD + Blender).',
    code: `1. FLOATING ISLAND LIGHTING (Lumen + Nintendo Sky Feel)
   - SkyAtmosphere + VolumetricCloudComponent + DirectionalLight (Golden Hour Warm).
   - PostProcessVolume (Infinite Extent):
     * Bloom: Intensity 0.45, Threshold 1.1 (Emissive Glow für Storm Blade & Hacker!).
     * Depth of Field: Subtle Aperture f/4.0 auf Hintergrund-Wolkeninseln.
     * Color Grading: Saturation 1.08 für Fortnite/Street-Fighter Lesbarkeit.

2. 3D STICKMAN OUTLINES (Material / Inverted-Hull)
   - Duplicate Mesh oder Overlay Material mit "Two Sided = false" (Front-Face Culling).
   - World Position Offset = VertexNormalWS * LineThickness (0.025m).
   - Emissive Color = FighterAccent * 4.5 (Cyan #00E5FF / Storm #38F6FF / Amber #FF7B1C).

3. 2D FIGHTERS IM 3D-RAUM (Crimson Vector, Shadow Vector, Ink Sketch)
   - PaperZD AnimInstance (60 FPS Flipbooks oder prozedurale Vector-Planes).
   - Material: Unlit + Masked / Translucent -> Beleuchtung zerstört 2D-Kontrast NICHT!
   - Cast Dynamic Shadow = ON (schwarzer Bodenschatten ankert 2D-Kämpfer auf der 3D-Insel!).

4. NIAGARA VFX PACK
   - NS_SmearTrail: Ribbon Renderer mit Custom UV Fade + White Hot Leading Edge.
   - NS_LightningKatana: Beam Emitter mit Curl Noise & 60Hz Jitter-Update.
   - NS_Starburst2D: Billboard Sprite (10-Zacken-Stern) für 2D-Vector-Hits!

5. LANGZEIT-PROGRESSION (USaveGame)
   - Speichere Level, XP, Rang-Punkte, Aether-Shards, 50 Stufen (1–3 Sterne),
     Endless Rift Bestwert, KI-Lernprofil (Jump/Dash/Block/Projectile Frequenzen)
     und Sprache (DE/EN/ES/TR) in UCampaignSaveGame.`,
  },
  {
    id: 'ue_mobile',
    label: '5. UE5 Mobile & Ring-Out',
    filename: 'Source/VectorClash/Mobile/MOBILE_AND_ADAPTIVE_AI.md',
    summary:
      'Unreal Engine 5.4 Android/iOS Setup: Touch-Buttons (Boxen, Rutschen, Sprung, Spezial), KillZ Ring-Out Volume & lernende NPC-KI (Behavior Tree).',
    code: `1. UNREAL ENGINE 5 MOBILE TOUCH (Enhanced Input + UMG)
   - Aktiviere "Mobile Forward Shading" + "Vulkan ES3.1" (stabile 60 FPS auf Handy!).
   - Erstelle WBP_TouchHUD (CommonUI):
     * Links: Links (◀), Rechts (▶), Rutschen (Slide)
     * Rechts: Sprung (Jump), Boxen (Light), Tritt (Heavy), Spezial, Block, Dash
   - Binde jeden Button über "EnhancedInputLocalPlayerSubsystem -> InjectInputForAction".
   - Setze "Use Mouse for Touch = true" für schnelles PC/Handy-Testing.

2. RING-OUT (Smash Bros Floating Island Drop-Off)
   - Entferne seitliche Blocking Volumes.
   - Platziere unter der Insel (Z = -650) ein KillZ / TriggerBox Volume:
     OnActorBeginOverlap -> TriggerRingOutKO(AFighterCharacter* Fallen)
     * Spiele Niagara-Licht-Säule nach oben ab + Kamera-Shake + Slow-Mo (TimeDilation 0.3).
   - Ledge-Grab Box an den Kanten: SetMovementMode(MOVE_Flying) -> Mantle Timeline.

3. LERNENDE ADAPTIVE KI (UAdaptiveAIComponent)
   - Merkt sich Spieler-Gewohnheiten sanft über Exponentiellen Mittelwert (Alpha = 0.22):
     * JumpFreq -> erhöht Anti-Air-Rate leicht
     * ProjFreq -> erhöht Block-/Sprung-Reaktion leicht
   - Basis-Schwierigkeit startet niedrig (Rookie/Leicht) und steigt mit jedem Kampf:
     EffectiveAggro = FMath::Clamp(BaseDiff + MatchesLearned * 0.025f, 0.35f, 2.0f);

4. KADER-TIPP (Copyright-Sicherheit)
   - Keine geschützten Markenfiguren wie Minions (Universal/Illumination) nutzen!
   - Stattdessen Public-Domain-Legenden (z.B. Staff Master) oder eigene Designs (Volt Capsule).`,
  },
];
