# Sound sources

The original 14 interface recordings are by **Kenney**, released under **CC0 1.0**.
Official pack licenses checked on 2026-12-04:

- [Sci-fi Sounds](https://kenney.nl/assets/sci-fi-sounds)
- [Interface Sounds](https://kenney.nl/assets/interface-sounds)
- [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)

AAC copies come from the public Atomcut library mirror. Its manifests preserve the original OGG filenames:

- [Sci-fi manifest](https://github.com/novincode/atomcut-library/blob/main/packs/kenney-sci-fi-sounds/pack.json)
- [Interface manifest](https://github.com/novincode/atomcut-library/blob/main/packs/kenney-interface-sounds/pack.json)

| Local file | Original recording | Use |
| --- | --- | --- |
| computer-noise-000.m4a | computerNoise_000.ogg | Connection, data transmission, hacking |
| force-field-000.m4a | forceField_000.ogg | AI ignition, hologram selection, rank energy |
| low-frequency-explosion-000.m4a | lowFrequency_explosion_000.ogg | Invasion, villain stamps, defeat, upper ranks |
| impact-metal-004.m4a | impactMetal_004.ogg | Stamps and the Crosswall transition |
| door-close-000.m4a | doorClose_000.ogg | Intro shutdown |
| space-engine-low-000.m4a | spaceEngineLow_000.ogg | Low filtered atmosphere during the AI transmission only |
| click-001.m4a | click_001.ogg | Volume feedback |
| select-002.m4a | select_002.ogg | Filters, sorting, navigation, rank confirmation |
| open-001.m4a | open_001.ogg | Character files and accordions |
| close-001.m4a | close_001.ogg | Closing files and accordions |
| scroll-003.m4a | scroll_003.ogg | Hologram scans and image transitions |
| confirmation-002.m4a | confirmation_002.ogg | Entry modes, Golden Mile and Carnival accents |
| glitch-002.m4a | glitch_002.ogg | Transmission interference and corrupted glyphs |
| tick-001.m4a | tick_001.ogg | Quiet hover and AI text ticks |

Files remain unmodified. `../sound.js` applies peak compensation, gain envelopes,
filtering, playback speed, stereo positioning and layered mixing at runtime.
Samples are hosted locally with the site; no audio service or external hotlink is used.
The first user gesture unlocks playback. Mute and volume persist between pages.
Background tabs suspend audio; skipping the intro cancels all of its pending sound.
Rapid changes replace the previous cue in the same group, with a short fade.

## Revised intro sound design — 2026-12-04

Eight edited WAV assets replace the intro's cropped UI ticks and stacked startup sounds.
All additional source recordings are CC0 1.0; no subscription library is required.

- **rubberduck**, [60 CC0 Sci-Fi SFX](https://opengameart.org/content/60-cc0-sci-fi-sfx), original [archive](https://opengameart.org/sites/default/files/60-sci-fi-sfx_0.zip).
- **noirenex**, [Sci-Fi Alarm](https://freesound.org/people/noirenex/sounds/159453/), CC0. Source: Freesound high-quality MP3 preview, 7.144 seconds.

| Edited asset | Source and processing | Role |
| --- | --- | --- |
| ai-phoneme-a.wav | rubberduck sfx_08a.ogg, 0.120–0.245 s; tonal band shaping and tapered envelope | AI syllable A |
| ai-phoneme-b.wav | rubberduck sfx_08b.ogg, 0.160–0.285 s; tonal band shaping and tapered envelope | AI syllable B |
| ai-phoneme-c.wav | rubberduck sfx_08a.ogg, 0.300–0.435 s; tonal band shaping and tapered envelope | AI syllable C |
| ai-link.wav | rubberduck sfx_16a.ogg, 0.020–0.560 s; band shaping and fades | Single connection sound |
| intrusion-hit.wav | rubberduck sfx_01b.ogg; band shaping and normalization | Initial breach |
| intrusion-escalation.wav | noirenex alarm excerpts + reversed rubberduck sfx_18a.ogg + sfx_12c.ogg; 3.4 s edited composition with accelerating warning pulses, increasing pitch and rising energy | Hacking escalation |
| intrusion-stamp.wav | rubberduck sfx_12c.ogg, first 0.230 s; band shaping and fades | Four takeover signatures |
| system-sever.wav | rubberduck sfx_16b.ogg; resampling, band shaping, 0.560 s envelope | Connection severed |

Edited clips are 44.1 kHz, 16-bit PCM WAV. Speech is triggered by the text reveal,
including reduced-motion mode, with accents at word boundaries and a lower corrupted
register during the warning. Startup plays one short connection cue and no ambience.
The entry timeline waits up to 1.8 seconds for decoding. Playback never queues glyphs
behind bulk downloads; stale cues are discarded. Muting, skipping and page hiding
cancel scheduled sources, including the complete intrusion composition.
