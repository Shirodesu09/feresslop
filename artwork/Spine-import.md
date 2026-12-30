# Masque of Blood · Spine 4.3

Use Import Data on each JSON file. Keep the adjacent images folder with the file. Each skeleton is an independent Spine 4.3 JSON export with its own setup pose. Save any editor work to a separate project before regenerating the assets.

| File | Animations | Use |
| --- | --- | --- |
| arlequina/Arlequina.json | vigil, beckon, blood-moth, blood-lash, encore | The performer and her casting sockets |
| reliquary/Tear.json | breathe | The hovering jewel, with a spark bone for the moving glint |
| reliquary/Moth.json | flutter | Crowned butterfly with four wing hinges and two blood attachment points |
| audience/Guests.json | vigil, curse | All 35 unique spectators in their seats, with head turns, body motion and 69 eye lights |

The game samples each seat on a staggered clock and clips the SVG portraits to the theatre's railings. Arlequina and the two props use Spine PixiJS. The moth flight path, jewel glint, blood beam, impact particles and game reactions are composited in the game. The individual skeletons do not include the theatre or the reels.

The runtime files are included alongside their skeletons. The shared reliquary atlas serves both the butterfly and the jewel. The viewer and web game were tested with the official 4.3 runtime. The JSON packages have not been imported into the desktop editor here.
