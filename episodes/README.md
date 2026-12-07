# Episodes Directory

Episode media, transcripts, `director.yaml`, and compiled `build/` outputs are gitignored to keep large video files and personal recordings out of version control.

Create a new episode from `engine/`:

```bash
cd engine
npm run vp -- init my-episode
```

Then place your OBS dual-canvas recording at `episodes/my-episode/media/raw_dual.mkv` (or `.mov`) and run:

```bash
npm run vp -- clean my-episode
npm run vp -- cut my-episode
npm run vp -- context my-episode
```
