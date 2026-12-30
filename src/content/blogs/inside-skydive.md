---
title: "Inside Skydive: how OpenAI streams a desktop to a model"
description: "What happens between asking Skydive to edit a file and watching the cursor move? A tour of capture, WebRTC, command execution, local state, and safety checks that run inside the loop."
topic: Engineering
date: 2026-12-30
cover: /images/skydive-cover.webp
draft: false
---

Tell Skydive to open an invoice, change its due date, and save it. A moment later the mouse is already moving. The cursor selects the old date, types the new one, and the file closes before you finish watching.

That short clip hides a long path. The screen has to become a stream, the stream has to reach a model that can see and hear continuously, and the model’s decisions have to come back as precise clicks and keystrokes on your Mac. All of that has to happen inside the pauses a person would not notice.

OpenAI has published the product description and the Skydive appendix of its [GPT-6.1 Terra system card](https://deploymentsafety.openai.com/gpt-6-1-terra/skydive), but not a full architecture paper. The implementation details below combine those official statements with independent read-only inspections of the installed macOS app, chiefly the [reverse-engineering notes by aezizhu](https://github.com/aezizhu/skydive-reverse-engineering) and the [read-only teardown by AY Automate](https://www.ayautomate.com/blog/openai-skydive). Where a claim comes from a teardown rather than OpenAI, or is an inference from observed behavior, I say so.

## The loop that made computer use slow

Older computer-use agents worked in turns. The model asked for a screenshot, waited for the image, thought about it, chose an action, and asked for another screenshot to see what happened.

Draw that timeline:

```text
take screenshot -> upload -> model thinks -> click -> wait -> take screenshot -> ...
```

Every step adds delay. Worse, the model is blind while it acts. It only learns whether the menu opened when the next screenshot arrives. A task with forty steps pays that cost forty times.

OpenAI says it rebuilt the computer-use stack around a different assumption: the model should keep seeing the screen while it works. Skydive sends a live video feed of the desktop and streams voice as audio tokens. The model can perceive the result of an action while that action is still settling, and a user can correct it mid-task.

The claimed result is large. OpenAI reports Skydive reacting **17× faster** on its Default tier and **26× faster** on Fastest, measured as the time between seeing new information and clicking, compared with the same GPT-6.1 Terra model in ChatGPT’s existing computer use. On OSWorld 2.1, OpenAI says average task time fell from about **11 minutes to about 2 minutes** with similar accuracy. Those are vendor numbers, not independent measurements. They still point at the right question: what has to change to make a perception-action loop feel continuous?

## The shape of the system

Skydive runs across your Mac and OpenAI’s servers, connected by a live WebRTC session.

<figure class="system-diagram">
  <div class="system-flow">
    <div class="system-node">
      <strong>Your Mac</strong>
      <span>Captures the screen and audio</span>
      <span>Executes clicks and keystrokes</span>
      <span>Keeps tasks and history in SQLite</span>
    </div>
    <div class="system-link">
      <strong>WebRTC session</strong>
      <div class="system-track system-track-media">
        <span class="system-arrow" aria-hidden="true"></span>
        <span>H.264 video and Opus audio</span>
        <small>Mac to model</small>
      </div>
      <div class="system-track system-track-control">
        <span class="system-arrow" aria-hidden="true"></span>
        <span>Commands over a data channel</span>
        <small>Model to Mac</small>
      </div>
    </div>
    <div class="system-node">
      <strong>OpenAI servers</strong>
      <span>GPT-6.1 Terra processes the live feed</span>
      <span>Safety checks review actions before they run</span>
    </div>
  </div>
  <figcaption>The Mac sends a live feed. The model sends back commands, and the next frames show the result.</figcaption>
</figure>

Independent inspection puts the model in OpenAI’s cloud, not on the computer. The Mac app is roughly 43 MB in the inspected build (`26.1213.1002518`): a native Swift binary, an embedded build of LiveKit’s WebRTC stack, and a small helper app for global shortcuts. The teardown reports no local machine-learning weights or Core ML dependencies. The Mac captures, connects, and executes. The model watches and decides.

That split explains several design choices later on. Video has to be compressed well enough to stream. Voice has to arrive without waiting for a separate transcription step. Commands have to travel over the same low-latency connection as the media. And safety checks cannot wait for a separate request-response round trip between every action.

## Seeing continuously: capture and encoding

The capture path starts with Apple’s **ScreenCaptureKit**, the framework that lets macOS apps capture the screen through the system compositor. The app receives frames as pixel buffers and hands them to **VideoToolbox** for hardware H.264 encoding. The reverse-engineering notes also mention HEVC support, H.264 Annex-B samples, and a `DisplayFrameFence` that drops stale frames when encoding or transmission falls behind.

Two details matter more than the codec names.

First, Skydive hides its own windows from the model by default. If the on-screen launcher and drawing overlay were part of the video, the model could mistake its own controls for something in the app it is operating. A setting called “Let the model see Skydive” turns that exclusion off. In the teardown, the capture filter excludes Skydive’s own panel, while other apps remain visible.

Second, the model does not think in macOS points. It sees a **picture**: a composited image in picture-pixel coordinates, with a large view of the active display and smaller thumbnails for other displays. When the model moves into a thumbnail region, the client can switch the main display. Retina scaling, display UUIDs, and conversion between picture pixels and desktop points stay on the Mac. This is a small architectural decision with large consequences: the cloud model never needs to know a monitor’s physical geometry, and the client owns the mapping.

The video feed is not a recording of the session. It is a continuous input to inference. The client also instruments the path with timestamps for capture, queueing, encoding, model request, first token, injection, and frame completion, which is how a latency-sensitive system finds its bottlenecks.

## Hearing and speaking in the same stream

Voice is not a text box with a microphone icon bolted on. According to OpenAI, speech goes “straight into the model as a stream of audio tokens.” The Mac encodes microphone audio as 48 kHz stereo PCM into Opus, typically in short frames, and sends it over the WebRTC audio track. A second audio track can carry Skydive’s spoken reply back to the user.

The reverse-engineered client also supports system audio capture and mixes microphone and system sound. That is useful when the task involves a video, a call, or a sound cue on the computer. It also widens the privacy boundary: the microphone is optional, but any audio source the user enables is part of what the model can hear.

Skipping a separate speech-to-text step changes the rhythm of a session. The model can begin acting while the user is still describing the rest of the request, which OpenAI says Skydive often does. It can also be interrupted by a new spoken instruction. The command protocol includes an `audio_clear` event for cutting off the current audio context, and the app supports changing direction mid-task. In the launch timeline, text can start appearing in a target app while the speaker is still talking.

That behavior only works because perception and action share one live session. If the user had to finish a sentence, wait for a transcript, send it to a model, and receive a plan before the first click, the “speed of thought” framing would collapse back into a request-response loop.

## One connection for the whole session

The transport is **WebRTC**, using the embedded `LiveKitWebRTC.framework`. The inspected app opens a session through a signaling endpoint on `chatgpt.com`; the exact URL scheme in the teardown is `https+skydive-v1://chatgpt.com/realtime/sd`. Authentication reuses the ChatGPT / Codex account already signed in on the machine rather than asking for a separate Skydive password.

WebRTC is a good fit because it already solves the hard parts of real-time media: ICE connectivity checks, DTLS encryption, SRTP for audio and video, congestion control, and data channels. The teardown reports WebRTC reservation logic that pre-binds sockets and pre-negotiates parts of the session while Skydive is idle, aiming to remove connection setup time when a user starts a task.

Inside that connection, the traffic separates into two planes:

- **Media tracks** carry H.264 video upward and Opus audio in both directions.
- **A reliable SCTP data channel** carries JSON control events, identified in the app by the protocol string `SkydiveEvents/1`.

The data channel is where the architecture becomes visible. Events observed in the client include `session.created`, `computer.commands`, `computer.command.results`, `computer.safety.started`, `computer.safety.finished`, `state_snapshot`, and memory history events. An event envelope carries fields such as event IDs, command IDs, metrics, frame IDs, and session state. The app enforces size limits on events and attachments; the analysis lists a 64 KiB event ceiling, with larger state and history transfers chunked.

This is not a generic “call an API for every click” design. A single long-lived session keeps the multimodal context warm and gives the model a continuous timeline of video, audio, commands, results, and safety events. It also lets the client upload a fresh frame after executing a command through the same media track, closing the perception-action loop without opening a new HTTP request each time.

## A small language for actions

The cloud model does not send Python or shell commands to the Mac. The inspected client parses a compact, line-oriented command language from `computer.commands` and executes it locally. A simplified batch looks like this:

```text
move 412,268
click
hotkey cmd+a
text Invoice — March
press tab
wait 350
```

The exact grammar is richer than that example. The reverse-engineering report catalogs pointer commands (`move`, `click`, `drag`, `scroll`, `mouse` hold/release), keyboard commands (`press`, `hotkey`, `text`), waiting and inspection (`sleep`, `wait`, `inspect`), session control (`stop`, `hangup`, `release`, `confirm`, `confirm.cancel`), task lifecycle commands, symbolic shortcuts such as Spotlight or Mission Control, and drawing commands for annotations. AY Automate counts 17 top-level action verbs in the installed app; the larger grammar includes parameters and drawing subcommands.

Several rules are deliberate:

- **Held input is state.** If a modifier or mouse button is held, it stays held until released. The client even warns the model to use `release` before typing text when keys are still down. This makes drags, selections, and multi-key shortcuts reliable instead of treating every command as an isolated event.
- **Coordinates are in picture pixels.** The model points at what it sees. The client translates those points back into the desktop point coordinate system, including Retina scale and multi-display layout.
- **Speed is explicit and local.** The model can request a movement speed, while the client also has action-speed presets such as deliberate, balanced, and fast. Movement is paced with quiet periods after clicks and keystrokes so the target app can catch up.
- **Drawing is a first-class output.** `canvas`, line, fill, polyline, and text annotations let Skydive circle a button or show a note on top of the screen without taking control of the pointer. That is how guide mode differs from act-for-me mode.
- **Risk can pause the batch.** `confirm` and `confirm.cancel` are part of the same command stream, not a separate dialog system glued on afterward.

A constrained command language has advantages on both ends of the network. For the model, it shrinks the output space: a valid action is a short line with a known verb, not an arbitrary script that has to be sandboxed. For the client, it makes execution inspectable, batchable, and safe to interrupt. The model still has to decide what to do, but the vocabulary of doing it lives on the Mac.

## Doing the work on the Mac

The executor is a native macOS input layer with several backends. The default injects Quartz events (`CGEvent`) for pointer and keyboard actions. A second path uses IOKit HID events or the HID manager for apps that ignore ordinary synthetic events, such as pointer-lock games. A third uses Accessibility actions on UI elements, which can operate a control without moving the physical pointer there. The teardown also notes a still-screenshot path and Accessibility tree types, though whether accessibility text is sent to the model is not proven.

The hard part is not clicking. It is clicking **without stealing focus**. If the Skydive launcher became the key window, the next keystroke would go to Skydive instead of the target app. The app therefore uses a non-activating panel and focus-borrowing machinery (`SecureInputFocus`, `KeyWindowTracker`, `BorrowedFocusNotifications`) to direct synthetic input to the intended application. The main window is also not sandboxed in the inspected build; a small helper app is sandboxed and manages the global shortcut after login.

Equally important is knowing when to stop. The client monitors physical input separately from its own synthetic events. When the user moves the mouse or presses a key, the agent’s current batch can be interrupted and any held inputs released. OpenAI states that user inputs always take priority over agent inputs, and that moving the mouse takes control back. The stop control is the on-screen button, pressing Escape twice, or the same shortcut used to start a session. In the client, physical-input interruption and a `release` command enforce that policy at the input layer.

Annotations are another window layer. Transparent, click-through canvas windows sit above the desktop and render ink, labels, and highlighted regions. They are excluded from capture by default, so the model does not see its own drawing as part of the app. The same infrastructure can guide a person through a task or annotate what the agent is about to do.

## State that survives a long task

A streaming session is easy to mistake for a stateless pipe. Skydive is stateful on the Mac as well as in the cloud. The teardown documents a per-account SQLite database at `Tasks/<account-hash>/primary.sqlite3` containing tasks, history items, notes, attachments, and sync metadata.

The schema and event names reveal a careful sync engine rather than a simple local log:

- **Revisions and writer fencing.** A singleton state row tracks revisions and a writer epoch. Client and server exchange updates with a base revision, and conflicts can be rejected and retried. That keeps two copies of task state from silently diverging.
- **A persistent outbox.** A `pending` table records submissions and intents until they are acknowledged, so a dropped connection does not lose an action the user already requested.
- **Encrypted or sealed blobs.** Task files, history media, and some stored data use ciphertext or sealed fields in the inspected schema.
- **One active session per account.** An `rtc_reservation` row acts as a reservation or mutex. Opening a second Skydive session on the same account produces an error rather than letting two agents fight over the same tasks and desktop.
- **Retention controls.** History items carry expiration times and a retention policy; old tasks and orphaned files are cleaned up.

There is also a small **notes filesystem**. Tasks can keep note files, and the model edits them with a patch syntax rather than rewriting whole documents every turn. For a long-running task, notes become durable working memory: what has been tried, what the user asked for, what is still open. History and attachments are paged and chunked through explicit memory requests, with size limits in the protocol.

Finally, behavior is **server-driven**. The teardown finds that the session delivers the system prompt, command syntax, model choices, reasoning effort, context reset threshold, and task limits from the server. The client can parse the command language, but the server can change the prompt and behavior without shipping a new app update. The inspected model identifiers are `sd-fast` for Default and `sd-ultrafast` for Fastest; both resolve to GPT-6.1 Terra in OpenAI’s description.

## Safety moved inside the loop

The old screenshot loop had an accidental benefit: pauses between turns gave safety systems time to inspect an action before it ran. A continuous stream has fewer natural break points. The launch video calls this out directly, and OpenAI’s response is a safety stack that checks synchronously, before a response or action proceeds.

The system card describes a two-tier design:

1. **First-tier probes** run quickly on every action or response. They look for biological, cybersecurity, misalignment, and auto-review risk. According to the system card and OpenAI’s launch explanation, the probes can inspect the model’s internal activations as well as its outputs, letting a classifier flag risky intent without waiting for a long text review.
2. **A second-tier reasoning monitor** receives anything the first tier flags and makes the slower final decision. It replaces the previous reasoning-model monitoring step and is tuned for lower latency.

The published recall numbers show the trade-off:

| Stage | Category | Skydive recall | Existing safeguard |
| --- | --- | ---: | ---: |
| First tier | Biological | 90.3% | 94.6% |
| First tier | Cybersecurity | 90.2% | 90.6% |
| First tier | Misalignment | 82.1% | 80.7% |
| First tier | Auto-review | 95.2% | not applicable |
| Second tier | Biological risk | 95.3% | 80.0% |
| Second tier | Cybersecurity | 90.3% | 77.3% |
| Second tier | Misalignment | 99.6% | 99.5% |
| Second tier | Auto-review | 98.8% | not run |

Read that table carefully. The second tier improved a lot, especially for biological and cyber risks. But the first tier is the gate: anything it misses never reaches the second tier. First-tier biological recall is also slightly lower than the existing safeguard. OpenAI does not publish false-positive rates in the appendix, and the system card has no Skydive-specific prompt-injection evaluation, even though the agent reads whatever appears on screen.

The client side of safety is visible in the protocol. `computer.safety.started` and `computer.safety.finished` bracket a review, and the UI has states for checking, waiting, and denial. A `confirm` command carries a duration and can wait for the user to approve or cancel before a risky action. OpenAI says Skydive pauses for review before sending a message or permanently deleting files, and that user input can interrupt it. These are product guardrails on top of the model-level training.

The system card is explicit that the safeguards reduce risk rather than eliminate it. Human red teamers found 31 issues; after fixes, 24 were retested, and 6 still fully reproduced while 2 partly reproduced. The appendix also reports a small regression on unauthorized external communication in the Skydive harness compared with Codex. For a system that can act at hundreds of clicks per minute, that is the central safety tension: faster checks make intervention possible, but a miss is also faster.

## What crosses the network, and what is kept

Skydive’s data boundary is the whole screen. To operate a computer, the model sees what is visible: messages, documents, passwords on screen, other people’s information in apps. OpenAI says the app can only see what is on screen at that moment and can only hear audio when it is on and listening.

OpenAI’s stated retention policy is narrow. The launch post says images, video, and microphone audio from the Skydive app are never stored or retained, and the Help Center says OpenAI does not train on Skydive app data. If a safety check flags a concern, OpenAI may keep a transcript of what was prompted or said, a text summary of what was on screen, and a record of actions. These are policy commitments. The stream is encrypted in transit, but it is not end-to-end encrypted in a way that hides it from the model and safety monitors, because those systems must inspect it.

On macOS, Skydive needs Screen Recording and Accessibility permissions; the microphone is optional if you type. The read-only inspection also found the app is not sandboxed and includes a Full Disk Access onboarding flow that public OpenAI pages did not mention at the time. The boundary is therefore not just “what leaves the Mac” but “what the app is permitted to access while it is there.”

## Where the speed comes from, and where it stops

It is tempting to attribute the speed to one optimization. The architecture suggests it is a stack of smaller removals:

- **No screenshot request per turn.** Video arrives continuously, so the model does not spend a round trip asking for an image.
- **Perception overlaps action.** The model sees the menu open or the field change while it is still working.
- **Video compression sends changes.** Consecutive desktop frames are mostly identical, so H.264 can represent them more cheaply than a sequence of full still images.
- **Audio tokens skip a separate speech-to-text turn.** Voice enters the same model timeline as vision.
- **Commands execute locally.** A batch of actions does not need a network round trip for every click.
- **The transport is pre-warmed and multiplexed.** Media and control share one WebRTC session rather than opening a new request per step.
- **Safety probes run in parallel with generation.** They are designed to fit inside the loop instead of adding a serial review call to every action.

The limits are just as architectural. Skydive still waits for apps and websites to load. It still has to obey applications that throttle synthetic input. Moving the cursor has physical pacing, and high-risk actions can wait for a human. Model speed and action speed are separate settings: Fastest uses more compute and burns through usage limits about nine times faster than Default in OpenAI’s own weekly-hour table. And the published speed ratios measure a narrow “see new information and click” interval, not the total time to finish every kind of task.

The broad lesson is that streaming does not just make an existing agent faster. It relocates the hard problems. State has to survive a long-lived connection. Input injection has to be interruptible and focus-safe. Safety has to make decisions inside the loop rather than between turns. And the model has to be trained to use continuous visual and audio context, not just a pile of screenshots.

## Why the design is hard to copy

Seen from the outside, a Skydive clone looks straightforward: capture the screen, call a vision model, click where it says. The reverse-engineering notes even include an implementation sketch for a minimal version using a WebSocket and JPEG frames.

That sketch is a useful way to see where the moat is. A WebSocket prototype can demonstrate the idea, but it reintroduces the request-response loop and loses the continuous timeline. Matching the full system requires three layers to line up: a model that can consume interleaved video and audio and emit a constrained command language at low latency; a native client that can capture, encode, inject, arbitrate, and recover state on macOS; and a serving stack that streams media and runs safety checks before actions land. Each layer is difficult alone. The speed comes from removing the seams between them.

## Sources and what is still unknown

Official sources:

- [Meet Skydive](https://openai.com/index/meet-skydive/) — launch description, speed claims, privacy statement, availability, and user-control behavior.
- [GPT-6.1 Terra system card, section 10: Skydive](https://deploymentsafety.openai.com/gpt-6-1-terra/skydive) — safety architecture, recall tables, red-team results, and limitations.
- [Using Skydive on Mac and Windows](https://help.openai.com/en/articles/20001745-using-skydive-on-mac-and-windows) — permissions, usage, and data-handling details.

Independent inspections and analysis:

- [OpenAI Skydive (macOS) — Reverse Engineering Notes](https://github.com/aezizhu/skydive-reverse-engineering) — app bundle, WebRTC protocol, command language, capture pipeline, SQLite schema, and input execution.
- [How OpenAI’s Skydive works](https://aiwo.news/news/openai-skydive-real-time-computer-use-explained) — a plain-language summary of the launch and system card.
- [OpenAI Skydive Explained](https://www.ayautomate.com/blog/openai-skydive) — read-only inspection of the installed app, permissions, action verbs, and open questions.

Several details remain opaque: the exact frame rate and bitrate of the screen stream, how many tokens a frame consumes, what technically differs between Default and Fastest, the latency and false-positive rate of the safety probes, and whether accessibility-tree text reaches the model. Those gaps are a reminder that the public picture is assembled from a product announcement, a safety appendix, and careful observation of a client binary. The overall shape, though, is clear: Skydive is less a faster screenshot agent than a streaming system in which seeing, deciding, acting, and checking all happen in the same loop.
