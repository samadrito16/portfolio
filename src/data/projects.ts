export const email = 'contact.samadrito@gmail.com'
export const github = 'https://github.com/samadrito16'

export const socials = [
  ['GitHub',github],
  ['LinkedIn','https://www.linkedin.com/in/samadrito/'],
  ['X','https://x.com/SamadritoGhosh'],
  ['Instagram','https://www.instagram.com/samadrito16/'],
] as const

export type EngineeringNote = readonly [heading: string, subsystem: string, body: string]

export const projects = [
  {
    slug: 'justspeak',
    name: 'JustSpeak',
    platform: 'macOS',
    repo: github + '/JustSpeak',
    stack: ['Swift', 'SwiftUI', 'FluidAudio', 'WhisperKit'],
    release: 'v0.2.0',
    summary: 'On-device dictation for English, Hinglish and Benglish.',
    intro: 'Hold a key, speak in the languages you use every day, and release to type directly into the app you’re in.',
    title: 'From speech to the cursor',
    story: 'When I say “dictation coordinator dot swift,” I want the exact filename. JustSpeak uses the names and identifiers visible in a supported editor to recognize how a developer would write them.',
    demo: 'Correct a meeting time in English, dictate a line break in Hindi or switch scripts mid-sentence in Bengali. Choose a sample to follow each edit.',
    details: [
      [
        'Global hotkey boundary',
        'HotkeyStateMachine · NSEvent',
        'JustSpeak monitors device-dependent HID bitmasks in NSEvent flagsChanged events to tell physical keys like Right Option apart from Left Option. A press shorter than 250 ms opens a 330 ms double-tap window to latch hands-free dictation, while pressing any other key sets a suppression flag so ordinary shortcuts like Option-Tab cancel cleanly on release.',
      ],
      [
        'Resilient 16 kHz capture',
        'AudioCapture · AVAudioEngine',
        'The audio engine pins the built-in microphone when available, discards hardware buffers stamped before key-down, and verifies the tap format on every callback in case macOS switches routes before AVAudioEngine emits a configuration notice. A 250 ms watchdog retries stalled streams up to four times, stepping down voice-processing audio ducking or device pinning automatically so clamshell transitions never drop an utterance.',
      ],
      [
        'Two-tier voice activity gate',
        'VoiceActivityGate · Silero & EnergyVAD',
        'Voice activity detection runs concurrently with transcription so silence never leaks hallucinated text. Silero VAD warms up in a background task at launch, backed by an EnergyVAD fallback that estimates the noise floor from the 25th percentile of 20 ms RMS frames so brief 80 ms utterances pass while steady fan hum stays gated.',
      ],
      [
        'Strict engine routing',
        'EngineRouter · Parakeet & WhisperKit',
        'Auto mode keeps English offline on FluidAudio Parakeet v3 and routes mixed Hinglish or Benglish to WhisperKit locally—or Soniox and Sarvam WebSockets when cloud streaming is enabled. Explicit engine choices never silently substitute another provider, and FluidAudio compiles CoreML graphs at load time with a silent dummy pass so the first spoken word faces zero cold-start lag.',
      ],
      [
        'Mixed-script transliteration',
        'ScriptConverter · TextRules',
        'When Romanized output is chosen for Hinglish or Benglish, ScriptConverter scans scalar by scalar and feeds only contiguous Indic runs through Apple ICU transliteration, leaving punctuation, symbols, and URLs untouched. Dictionary rules run both before and after Latinization, followed by protected-token spelling normalization that skips inline code and email addresses.',
      ],
      [
        'Fail-closed context & IDE mode',
        'ContextReader · DeveloperVocabulary',
        'At key-down, a 80 ms Accessibility snapshot checks Secure Event Input, password managers, and concealed clipboard types before opening the microphone. In supported editors and terminals, a bounded 160 ms tree walk extracts filenames and camelCase symbols—converting phrases like “dictation coordinator dot swift” to exact identifiers while forcing local-only execution whenever code context is attached.',
      ],
      [
        'Guardrails on AI cleanup',
        'CleanupManager · CleanupGuardrails',
        'Transcripts and editor context are wrapped as sorted JSON data rather than prompt instructions under a hard 1.5 s non-blocking deadline. Before accepting an AI edit, deterministic guardrails verify that every number sequence, multilingual negation, protected identifier, and target script matches the raw pass—falling back to rule-cleaned text unless a local spoken repair like “5, actually 6:30” accounts for the difference.',
      ],
      [
        'Transient clipboard insertion',
        'TextInserter · NSPasteboard',
        'Before pasting, JustSpeak re-reads the frontmost bundle ID and refuses insertion if focus shifted or Secure Input turned on. Dictated text is tagged with org.nspasteboard.TransientType so clipboard managers skip it, previous clipboard items are restored after 180 ms only when system pasteboard policy already allows reading, and fallback typing chunks UTF-16 code units without ever splitting surrogate pairs.',
      ],
      [
        'Closed-grammar voice commands',
        'CommandParser · Model Lifecycle',
        'Command mode avoids open-ended LLM tool calls and maps speech through a fixed regex grammar, refusing destructive verbs immediately and re-verifying text selection at three checkpoints across 12 s AI transforms. Installed CoreML models use monotonic multi-phase download tracking and clear Apple’s E5RT bundle cache on deletion so multi-gigabyte compiled graphs never linger.',
      ],
    ] as readonly EngineeringNote[],
    source: '/blob/main/Core/Sources/JustSpeakCore/Speech/EngineRouter.swift',
    sourceLabel: 'Read the speech router',
  },
  {
    slug: 'extratouch',
    name: 'ExtraTouch',
    platform: 'macOS',
    repo: github + '/ExtraTouch',
    stack: ['Swift', 'SwiftUI', 'AppKit'],
    release: 'v1.1.0',
    summary: 'A customizable control surface for your Mac trackpad.',
    intro: 'A macOS menu bar utility that turns your trackpad into a customizable control surface for apps or websites, with buttons, sliders, and one-stroke gestures.',
    title: 'One trackpad, many layouts',
    story: 'A tab switch in Safari becomes a scroll through a pull request on GitHub. In Xcode, the same hand can draw a shortcut to build. I designed ExtraTouch around what you’re doing when you reach for the trackpad.',
    demo: 'Switch between apps and sites, build a layout from scratch or start with one of 54 templates. Try the controls on the virtual trackpad.',
    details: [
      [
        'Side-aware event tap boundary',
        'EventTapController · CGEventTap',
        'A dedicated user-interactive thread runs a session-level CGEventTap watching flagsChanged and pointer events. Using IOLLEvent device bitmasks rather than generic modifier flags lets Right Command act as the sole trigger, warping the cursor back to its frozen anchor while active and stamping ExtraTouch’s own synthesized events with a 0x4554_5443 tag so they pass through untouched.',
      ],
      [
        'Private multitouch & haptics',
        'MultitouchEngine · MTActuator',
        'ExtraTouch loads Apple’s MultitouchSupport framework at runtime via dlopen and reads the 96-byte MTContact struct directly, sanitizing non-finite coordinates and polling every 2.5 s to attach hot-plugged Magic Trackpads. Tactile clicks and slider detents fire directly on the matching device’s MTActuator with an 18 ms refractory window so rapid scrubs feel crisp.',
      ],
      [
        'Zone locking & passthrough',
        'TouchSessionCoordinator · TouchZoneGeometry',
        'At touch-down, coordinates lock into the top button strip, an edge slider, or the center drawing pad so drifting across boundaries mid-stroke never misfires—except on the top row, where sliding horizontally previews and fires whichever button you lift off. A 100 ms HUD reveal delay prevents flicker during quick shortcuts, two-finger touches immediately restore native macOS scrolling, and tiny center taps emit clean passthrough clicks.',
      ],
      [
        'Five-tuple URL specificity',
        'AppConfiguration · WebsiteURLRule',
        'Active layouts resolve in strict order across Website, App, Active Workflow, and Global layers. Website patterns normalize ports, schemes, and www prefixes, then rank matches across a 5-part score—browser scope, prefix versus glob path match, path length, exact versus wildcard host, and host length—so a pull-request rule beats a repository root rule predictably.',
      ],
      [
        'Zero-prompt browser inspection',
        'BrowserURLMonitor · Accessibility BFS',
        'Across 28 supported browsers, ExtraTouch checks Accessibility attributes first—scanning up to 160 nodes to depth 9 for an active web area or address field—so Safari, Chrome, Arc, and Firefox resolve URLs without triggering AppleScript automation prompts. AppleScript serves only as a cached fallback when Accessibility comes up empty, ignoring search queries and internal browser schemes.',
      ],
      [
        'Stepped & continuous edge physics',
        'ActionExecutor · CoreAudio & DisplayServices',
        'Edge tracks distinguish stepped actions like tab switching (emitting one step per 0.085 normalized travel) from continuous channels like CoreAudio volume, display and keyboard brightness, and pixel-accurate scrolling. Synthesized shortcuts use a private CGEventSource state so physically holding Right Command never leaks into the shortcut being dispatched.',
      ],
      [
        '48-point gesture recognition',
        'ShapeRecognizer · Leave-One-Out',
        'Each stroke is validated for minimum arc length and bounding diagonal, resampled to 48 evenly spaced points, centered, and uniformly scaled to preserve orientation so directional swipes never alias. Open paths incur a cosine direction penalty, matches below 0.76 or within a 0.055 ambiguity margin are rejected, and a built-in leave-one-out benchmark surfaces shape collisions during training.',
      ],
      [
        '54 templates & safe migrations',
        'TemplateLibrary · ConfigStore',
        'The catalog ships 54 app, website, and workflow presets alongside a flexible top row that supports custom button weights when three or fewer shortcuts are active. Configurations persist atomically with v1-to-v2 schema migration, timestamped backups before handling corrupt or newer-version files, and UUID regeneration on layout import.',
      ],
      [
        'Non-activating Liquid Glass HUD',
        'HUDOverlayController · NSPanel',
        'Running as a background menu-bar agent, the HUD lives inside a borderless, non-activating NSPanel at status-bar level that never steals keyboard focus from the active app. It measures SwiftUI fitting sizes dynamically, flips CoreGraphics coordinates across multi-monitor screen bounds, and morphs smoothly between button, slider, and stroke phases with GlassEffectContainer.',
      ],
    ] as readonly EngineeringNote[],
    source: '/blob/main/Sources/ExtraTouchCore/Recognition/ShapeRecognizer.swift',
    sourceLabel: 'Read the shape recognizer',
  },
  {
    slug: 'codewise',
    name: 'Codewise',
    platform: 'Web',
    repo: github + '/Codewise',
    stack: ['React', 'TypeScript', 'Monaco Editor', 'Express'],
    summary: 'An AI code editor with Live AI, code reviews and mock interviews.',
    intro: 'Debug with Live AI inside the editor. Review changes across files and practice interviews based on projects you’ve built.',
    title: 'Why did the results jump back?',
    story: 'Codewise can build an interview around your résumé. Here, a sample candidate lists iConnect. Choose an answer, handle a follow-up and see which trade-off to explain more clearly.',
    demo: 'You typed “co” and then “code”. The right results appeared for a moment, then vanished. Ask Live AI what happened, review the editor’s proposed fix and run the test again.',
    details: [
      [
        'Version-pinned Monaco edits',
        'useEditorAgent · LiveEditorEffects',
        'Every AI agent action captures Monaco’s model version ID and host revision before the request leaves the browser, discarding stale patches if the user types while waiting. Accepted rewrites stream chunked edits inside an atomic undo transaction and test inline comment tags through Monaco’s tokenizer first, falling back to virtual after-line decorations whenever inserting a real comment would break syntax.',
      ],
      [
        'Prefix-sliding tab autocomplete',
        'makeEditorProvider · autocomplete.ts',
        'Inline completions debounce at 90 ms after structural boundaries like parentheses and dots or 180 ms mid-identifier, checking a forward-sliding prefix cache before hitting the network. Rather than aborting an active request as the user keeps typing forward, the provider reuses responses up to 24 characters ahead while the backend masks secrets split across the cursor boundary.',
      ],
      [
        '11-step constitutional AI pipeline',
        'executeAiRequest · contextBuilder',
        'Requests load authoritative proctor, plan, and hint limits straight from database state rather than client payloads, then redact secrets and PII before touching credits. A byte-identical static system prefix maximizes provider prompt caching while untrusted user code, deduplicated runtime logs, and conversation history are isolated behind per-request random nonce fences.',
      ],
      [
        'Semantic cache & verified fixes',
        'conceptCache · verifier · counterexample',
        'Duplicate concurrent questions coalesce onto a single in-flight promise, and concept queries hit a 1024-dimensional pgvector cache gated by an equivalence check before spending model tokens. Code fixes are capped at five localized lines and executed against both visible and hidden test suites before delivery, while counterexample synthesis validates every failing input against hidden tests so official cases never leak.',
      ],
      [
        'Client Wasm & single-batch grading',
        'jsWorkerRunner · pyodideRunner · harnessBuilder',
        'TypeScript and JavaScript run client-side inside ephemeral Blob Web Workers with a 5 s hard kill, Python runs inside a pre-warmed Pyodide WebAssembly worker, and HTML previews run in opaque null-origin iframes with locked-down CSP headers. For compiled languages, a batch harness parses function signatures and grades every visible and hidden case in one sentinel-delimited cloud container call.',
      ],
      [
        'Multi-file Review Studio',
        'ReviewStudio · moduleSource · pythonHarnesses',
        'Browser-side review scenarios strip TypeScript annotations with a brace-aware state-machine scanner and wire a virtual CommonJS module graph inside an isolated iframe at zero server cost. Backend Python scenarios bundle mocked libraries behind per-run random hex sentinels, and multi-file AI patches reject any edit touching protected test paths or exceeding ten lines.',
      ],
      [
        'Full-duplex Live AI voice & screen',
        'liveRelay · PcmCaptureProcessor · LiveMediaClient',
        'Live sessions exchange single-use 30 s tickets over WebSocket subprotocols and enforce one active socket per user. An AudioWorklet downsamples microphone audio into 50 ms 16 kHz PCM frames alongside deduplicated 1 fps screen JPEGs, while coding-interview mode buffers audio chunks through an output guard so leaked code blocks or hints never reach the speaker.',
      ],
      [
        'Echo-aware turns & panel TTS',
        'InterviewTurnDetector · panelAudio · liveGuide',
        'Mock interviews disable generic server VAD in favor of a bounded RMS noise-floor detector with a 480 ms pre-roll, raised barge-in thresholds during interviewer speech, and a 3 s thinking-pause hold. Panel and group rounds split multi-persona cues into sequential Gemini TTS voices, while resume uploads wipe temporary buffers and purge quick-session text from memory on first use.',
      ],
      [
        'Hint gates, Prisma & proctor locks',
        'loadServerFacts · PostgresAiRepository · auth',
        'Hint depth from nudge to full reveal unlocks strictly server-side from elapsed time, failed attempts, or mastery pattern diagnoses, serving zero-credit reviewed hints that still pass leak checks on every read. Credits reserve atomically in PostgreSQL, learning paths use optimistic revision locks, and proctored contest or interview routes cut off all AI endpoints and live sockets within seconds.',
      ],
    ] as readonly EngineeringNote[],
    source: '/tree/main/src',
    sourceLabel: 'Explore the web app',
  },
  {
    slug: 'iconnect',
    name: 'iConnect',
    platform: 'Web',
    repo: github + '/iconnect',
    stack: ['TypeScript', 'WebRTC', 'Firebase', 'Cloudflare Realtime'],
    summary: 'Small-group video calls with a shared screen and live chat.',
    intro: 'Open a link and bring up to four people into a room with video, chat and a shared screen.',
    title: 'What travels where?',
    story: 'I wanted a group to be able to look at the same screen without losing sight of each other. A screen share travels as a separate stream, so all four cameras can stay visible while someone presents.',
    demo: 'Choose an action for Anya in a four-person call. Follow the arrows to see how the other three participants receive her update.',
    details: [
      [
        '12-seat RTDB admission & rules',
        'RoomConnection · database.rules.json',
        'While the room grew from 4 seats to 12, admission stayed serverless inside Firebase Realtime Database security rules. Each browser tab isolates its anonymous auth session in sessionStorage, arms onDisconnect cleanup before claiming seats 1 through 12, and enforces single-seat-per-UID invariants, bounded signaling payloads, and SFU transport rules declaratively.',
      ],
      [
        'Three unidirectional SFU links',
        'SfuMedia · SfuRoom',
        'Rather than multiplexing cameras, screen shares, and remote streams onto one PeerConnection, each client opens three unidirectional links—inputs, screen, and receive—backed by separate Cloudflare Realtime SFU sessions. A Durable Object serializes per-channel Cloudflare calls outside the room lock and checks membership generation before committing so mid-flight joins never leave orphaned tracks.',
      ],
      [
        '3-layer simulcast & visibility demand',
        'cameraEncodings · cameraLayoutFor · IntersectionObserver',
        'Publishers offer three simulcast layers (highest-to-lowest RIDs a, b, and c, unlocking 1080p only when a tile is pinned) and fall back cleanly to single-stream encoding if negotiation drops a layer. Each viewer’s IntersectionObserver unsubscribes off-screen cameras completely and requests only the resolution each layout needs, while publishers wait 3 s before stepping encoders down.',
      ],
      [
        'Adaptive screen & stereo audio',
        'captureScreen · nextScreenRate · preferScreenAudio',
        'Screen sharing runs on a high-priority pipeline defaulting to 15 Mbps, choosing 1728x1080 on 16:10 MacBook displays and rewriting SDP fmtp lines for 128 kbps stereo tab audio. Every 2 s, stats polling throttles auto frame rates across 60, 10, 5, and 2 fps on uplink drops, steps codecs from VP9 through AV1 and H.264 on CPU pressure, and flags real stalls only after 10 s of zero bytes.',
      ],
      [
        'Ephemeral chat & reliable delivery',
        'RoomDelivery · deliveryProtocol · session.ts',
        'Chat and 32 KB file chunks—capped at 10 MB per file and 100 MB in memory—ride P2P DataChannels in local emulator mode or binary-framed WebSocket envelopes through the SFU in production. The Durable Object prepends verified sender UIDs server-side, while RoomDelivery tracks per-recipient receipts, retries missed messages up to three times over five minutes, and stalls file chunks below 0.5 Mbps.',
      ],
      [
        'Seat-verified presenter handoff',
        'claimPresenter · readMediaRoom · Focus mode',
        'Exclusive presentation ownership is guarded by RTDB rules under rooms/$room/presenter, permitting lock eviction only when the recorded presenter has vacated their seat. Every SFU screen-publish request re-verifies seat ownership server-side, and calls with five or more participants automatically switch into Focus mode highlighting only the presenter, pinned participant, and active speaker.',
      ],
      [
        'Hysteresis speech & adaptive grid',
        'createSpeechDetector · galleryDimensions · ViewTransition',
        'Each unmuted track feeds an AnalyserNode sampled every 60 ms with dual-threshold hysteresis—two frames at 0.018 to activate, 0.012 to sustain, and a 300 ms release—so tiles never flicker between words. Container-queried CSS switches smoothly across six grid regimes up to 4x3, animating pin transitions via document.startViewTransition while sharing deterministic FNV-1a tile colors with chat bubbles.',
      ],
      [
        'Worker auth, team codes & SSRF guard',
        'worker/src/index.ts · TeamCodeDirectory · linkPreview',
        'A Cloudflare Worker verifies Google RS256 Firebase JWTs and active RTDB seats before minting 4-hour TURN credentials or upgrading SFU WebSockets. Short 4-digit team codes live in a single SQLite-backed Durable Object with 40-attempt collision checks and brute-force IP limits, while link-preview fetches validate every redirect hop against private, loopback, and CGNAT IP ranges.',
      ],
      [
        'WebGL2 virtual backgrounds & cleanup',
        'VirtualBackgroundEngine · RoomConnection.leave',
        'MediaPipe segmentation masks flow into 256x256 ping-pong WebGL2 FBOs using a motion-adaptive temporal shader and a 9-tap spatial edge filter with 12% ambient color wrap, switching to timer pacing when backgrounded and handing off the live GPU engine cleanly from Lobby to Call. On pagehide, keepalive SFU leave calls, Blob URL revocations, and 900 ms cleanup races release seats immediately.',
      ],
    ] as readonly EngineeringNote[],
    source: '/blob/main/src/webrtc/sfu.ts',
    sourceLabel: 'Read the media transport code',
  },
] as const

export type Project = typeof projects[number]
