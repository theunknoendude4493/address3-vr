# ADDRESS III: The Last Order (VR)

A PS1-style psychological horror game set on the night shift of a roadside diner in 1997. Five acts, three endings.
It runs in the browser with no build step, on a WebXR headset, a PC or a phone.

You have no legs. You move by slapping, pushing and pulling on floors, walls and counters with your hands.

## Play in VR

1. Open the page in a WebXR browser, such as the Meta Quest Browser, or a desktop browser with a PC VR headset connected.
2. Click the page, then choose **Play in VR**.
3. Clear some space around you. You will swing your arms.

WebXR only works over HTTPS or on `localhost`.

| Action | Right-handed | Left-handed |
| --- | --- | --- |
| Move, climb, jump | Push off any surface with either hand | Same |
| Turn | Either stick | Same |
| Use, hold to work | Point, right trigger | Point, left trigger |
| Drop or throw | Right grip | Left grip |
| Flashlight | Left trigger | Right trigger |
| Stand up tall / back down | X | A |
| Pockets | A | X |
| Pause | B | Y |
| Reset height | Y | B |
| Objectives and orders | Raise your left hand | Raise your right hand |

Hard slaps are loud, and The Patron hears them. Touch down softly.

Eye height, arm length, turn angle, left-handed mode and reduced flicker are in Settings.
Arm-swinging movement can cause motion sickness. Take breaks.

Contains horror themes, sudden sounds and flickering light.

## Run it locally

```
python3 -m http.server 8000
```

Then open `http://localhost:8000`. Keyboard, mouse and touch controls still work without a headset.

## Code

Plain scripts, loaded in order by `index.html`. `js/vr.js` holds the VR session, movement, hands and in-world menus.

[three.js](https://threejs.org) r160 is included under the MIT License. Fonts load from Google Fonts.
