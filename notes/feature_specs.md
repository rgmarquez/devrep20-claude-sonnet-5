# Progress: 14/20 complete

## Feature Specifications

- [x] # 1 - Neon Color Overhaul: Replace monochrome palette with vibrant per-entity neon colors (ship, asteroid tiers, bullets, UFOs) plus subtle glow via shadowBlur; keep vector-line style.
- [x] # 2 - Combo Multiplier Chain: Kills within a rolling ~1.2s window increase a score multiplier (x1→x8), shown as a HUD meter that decays; rewards fast sequential kills (variable reward/flow).
- [x] # 3 - Power-Up Drops: Asteroids/UFOs have a chance to drop a pickup (Rapid Fire, Spread Shot, Shield, Magnet); ship flies over to collect; timed buff shown in HUD.
- [x] # 4 - Screen Shake & Impact Juice: Brief camera-shake + white flash scaled to explosion size on asteroid/ship/UFO destruction for tactile feedback.
- [x] # 5 - Local High-Score Leaderboard: Persist top-10 scores+initials via localStorage; 3-letter initials entry prompt on game over when score qualifies.
- [x] # 6 - Achievements System: Unlockable achievements (e.g. First Blood, UFO Hunter, Survivor) trigger a toast popup and persist in localStorage.
- [x] # 7 - Wave Clear Recap Screen: Between waves, pause briefly to show score gained, wave bonus, and (later) upgrade choice, so pacing breaks happen at natural boundaries.
- [x] # 8 - Stardust Meta-Currency: Earn currency per run based on score/waves; spend between runs (attract/game-over screen) on small permanent perks (extra starting life, faster fire cooldown).
- [x] # 9 - Ship Skins/Unlockables: Cosmetic ship outlines/colors unlock at score or achievement milestones; selectable from attract mode.
- [x] # 10 - Near-Miss Graze Bonus: Award bonus points + a distinct sting/flash when a bullet or asteroid passes very close to the ship without hitting, rewarding risky flying.
- [x] # 11 - Frenzy Mode: Every few waves, a short timed burst of double score + faster spawns + intensified audio to spike excitement.
- [x] # 12 - Boss Mothership Wave: Every N waves, a large multi-hit "Mothership" UFO appears with a distinct attack pattern and big score payout.
- [x] # 13 - Dynamic Adaptive Music: Layered Web Audio drone/pulse whose intensity/tempo scales with on-screen danger (asteroid count/proximity), calm in attract mode.
- [x] # 14 - Richer Particle Debris & Engine Trail: More varied explosion shards/colors and a continuous faint particle trail behind the ship while thrusting.
- [ ] # 15 - Daily Challenge Seed: A deterministic daily asteroid field (seeded RNG) with its own separate localStorage leaderboard, refreshing at local midnight.
- [ ] # 16 - Shield/Overheat Mechanic: Player-activated temporary shield (extra key) that drains a meter and briefly blocks one hit, recharging over time.
- [ ] # 17 - Volatile Chain-Reaction Asteroids: Rare glowing asteroids that, when destroyed, trigger a small chain blast damaging/destroying nearby asteroids for combo bonus score.
- [ ] # 18 - Daily Login Streak Reward: First play of a calendar day grants a small starting bonus (extra shield charge or credit) with a "Welcome back" banner, persisted via localStorage.
- [ ] # 19 - Milestone Fanfare: Extra celebratory vector fireworks, sound sting, and brief freeze-flash when earning an extra life or beating the high score.
- [ ] # 20 - Threat Radar HUD: Small corner radar showing blips/direction for off-screen UFOs and nearest large asteroid cluster, building anticipation of danger.
