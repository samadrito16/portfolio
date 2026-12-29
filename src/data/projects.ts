export const email = 'contact.samadrito@gmail.com'
export const github = 'https://github.com/samadrito16'

export const socials = [
  ['GitHub',github],
  ['LinkedIn','https://www.linkedin.com/in/samadrito/'],
  ['X','https://x.com/SamadritoGhosh'],
  ['Instagram','https://www.instagram.com/samadrito16/'],
] as const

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
      ['Choosing a speech model', 'A language choice gives JustSpeak a useful starting point. In local mode, Parakeet handles English and WhisperKit handles speech that mixes Hindi or Bengali with English. After the models download, both paths work offline.'],
      ['How much can cleanup change?', 'Rules handle spacing and spoken commands. Optional AI cleanup can resolve a correction like “5, actually 6:30.” JustSpeak checks the result against the first pass and falls back if it loses a negation, changes an unrelated number or rewrites a protected name.'],
      ['Keeping track of the destination', 'A transcription can finish after you’ve switched apps. JustSpeak checks the target again before it pastes. If the destination changed, it puts the text on the clipboard and opens a copy window so you can choose where it goes.'],
    ],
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
      ['Which layout wins?', 'ExtraTouch looks for the most specific match first. A GitHub layout takes priority over Safari. If the site and app have no match, the active workflow takes over, with a global layout as the last fallback.'],
      ['Sharing the surface with macOS', 'The modifier is a boundary between two kinds of input. Holding it opens the control surface, while quick keyboard combinations and familiar multi-finger gestures can pass through. Apps that need exclusive control can be excluded.'],
      ['Teaching a shape with three strokes', 'Two drawings of the same shortcut rarely have the same size or speed. ExtraTouch samples 48 evenly spaced points along each path, then centers and scales the drawings. It compares a new stroke with three saved examples to decide whether to trigger the action.'],
    ],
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
      ['Giving Live AI the right context', 'A coach can explain a failed run more precisely when it sees the code that produced it. With active page sharing enabled, Codewise supplies the current editor contents and run summary alongside a typed or spoken question. Sharing a screen is a separate choice.'],
      ['Keeping edits under review', 'The editor ties a proposed change to the version of the code it read. If you keep typing while a suggestion is on its way, that version matters. Reviewing the diff before applying it protects more recent work and keeps the decision to run the change with you.'],
      ['Turning mistakes into practice', 'A review exercise connects a bug to a particular line and the behavior it breaks. A mock interview starts with a project and follows the reasoning behind it. In both cases, feedback points to a specific decision you can revisit.'],
    ],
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
      ['One upload for a room of four', 'Sending a separate copy to each viewer would make the presenter’s connection do the same work three times. Instead, the presenter uploads one screen stream to Cloudflare Realtime. A selective forwarding unit sends a copy to each viewer and keeps cameras on separate tracks.'],
      ['Keeping the room in sync', 'A call needs a shared answer to two questions. Who has a seat, and who is presenting? Firebase coordinates membership and connection setup. Browsers use those updates to decide which media streams to request.'],
      ['What stays after you leave?', 'WebRTC data channels carry messages and files between participants. The app holds chat history and attachments in memory for the meeting and clears its local copies when you leave. A file someone downloaded separately remains theirs.'],
    ],
    source: '/blob/main/src/webrtc/sfu.ts',
    sourceLabel: 'Read the media transport code',
  },
] as const

export type Project = typeof projects[number]
