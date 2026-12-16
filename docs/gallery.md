[EverOS Voiceprint](../README.md) &nbsp;·&nbsp; [Walkthrough](../README.md#the-coffee-test) &nbsp;·&nbsp; [Data flow](data-flow.md)

# The listening room

<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="media/voiceprint.png">
    <img src="media/voiceprint.gif" width="896" alt="Maya, Jules and Priya take turns speaking in the particle room. Each transcript appears with the speaker’s ID.">
  </picture>
</p>

When a voice matches, one figure lights up, the subtitle names the speaker and the transcript appears on their card. These screenshots show the [desktop](media/desktop.png) and [mobile](media/mobile.png) layouts with sample data.

<br>

## Four devices, one voice

[Watch all four demos](media/devices.mp4) · [Open the walkthrough](../README.md#four-devices-one-voice)

| Device | What the voice refers to | Watch | Still |
| --- | --- | --- | --- |
| Smart cockpit | Each driver’s preferred cabin temperature | [Two drivers](media/device-cockpit.gif) | [Climate controls](media/device-cockpit.png) |
| Smart glasses | A level and space on a parking sign | [Find the car](media/device-glasses.gif) | [Viewfinder](media/device-glasses.png) |
| PC | The current slide in a presentation | [Resume a review](media/device-pc.gif) | [Slide](media/device-pc.png) |
| Robotic arm | A spot on the desk for a mug | [Preview placement](media/device-robot.gif) | [Desk](media/device-robot.png) |

These recordings use sample voices and simulated inputs. Open [web/devices.html](../web/devices.html) from a local copy to try them offline. Drag a model to rotate it, or use the left and right arrow keys. Tap **−** or **+** on the cockpit display to change the temperature. On the PC and desk, you can select a slide or a spot directly on the model.

## Project handoff

[Watch a release review](media/handoff.gif) · [Play the video](media/handoff.mp4) · [Try the example](handoff.md#try-the-example)

| In session | After extraction | Decision |
| --- | --- | --- |
| [![Maya’s working memory](media/handoff.png)](media/handoff.png) | [![Priya’s episode](media/handoff-after.png)](media/handoff-after.png) | [![A reviewed handoff](media/handoff-review.png)](media/handoff-review.png) |

The example uses three fictional speakers and a shared Android release policy. The [decision record](../examples/decision.md) keeps the review time and next step together.

## In the app

The GIFs use simulated microphone input and service responses. The Mandarin video pairs synthetic voices with [recorded EverOS Open Source writes and searches](data-flow.md#verification). Timing and on-screen annotations are edited for clarity.

| Action | Watch | Inspect |
| --- | --- | --- |
| Enroll a speaker and assign an ID | [Recording](media/enroll.gif) | [Profile](media/enroll.png) |
| Match two voices during one conversation | [Remember](media/remember.gif) | [Transcripts](media/remember.png) |
| Extract memories and compare the same question | [Ask](media/ask.gif) | [Search result](media/ask.png) |
| Save two transcripts, then hear the answers in Mandarin | [Remember and ask · 27 s](media/voice-replies-zh.mp4) | [Saved transcripts](media/saved-to-everos.png) · [Test results](data-flow.md#verification) · [Playback](guide.md#reply-model) |

<br>

## Voice to memory

![Three speakers and the preferences attached to their user IDs](media/voice-memory.png)

Two people ask the same question and retrieve different preferences. This 15-second demo uses the app’s particle renderer, scripted dialogue and simulated responses.

[Animated GIF](media/voice-memory.gif) &nbsp;·&nbsp; [HD video](media/voice-memory.mp4) &nbsp;·&nbsp; [Still frame](media/voice-memory.png)

<br>

## Motion studies

<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="media/voice-memory.png">
    <img src="media/trio.gif" width="896" alt="A three-person particle scene with light passing from one speaker to the next">
  </picture>
</p>

[Three speakers](media/trio.gif) &nbsp;·&nbsp; [Five speakers](media/speakers.gif) &nbsp;·&nbsp; [Five speakers in HD](media/speakers.mp4)

**Try the camera.** Open [examples/room.html](../examples/room.html) in a WebGL browser from a local clone. Choose one to five speakers, switch the active voice, drag to orbit or double-click to reset. Compare the **Original** and **Current** camera presets. This preview uses simulated activity and works without a microphone or an API key.
