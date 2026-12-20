# VOID · Gravity Sandbox

This version replaces the shared sky with a single-player sandbox for Devisit. No requests go to the old shared sky. This version cannot import old stars.

## Deploy to Vercel

1. Extract the ZIP to a fresh directory. The root should contain index.html, style.css, physics.js, sky.js, app.js, mark.svg and assets.
2. Put those contents at the root of a clean static project. Remove the old project's API handlers and redirects if you reuse its repository. Keep any backup outside the publicly served directory.
3. Use the Other framework preset with no install command or build command. Serve the directory containing index.html. Preview before assigning your domain.

No server, database, API keys or remote libraries are needed. For local testing run `python3 -m http.server 8000` from the directory containing index.html and visit http://localhost:8000. Direct file opening can limit texture shading and storage in some browsers.

## Play

- Hold in empty space for at least 0.35 seconds to grow a planet. Release to launch or drag to aim. Press C or right-click for the creation wheel.
- Grab a world and throw it. A stationary release drops it with zero velocity. Tap it or press L for the list. Edit mass, density, velocity, temperature and name in the inspector. Follow locks the camera to a body. Press F to recenter.
- Press Space to pause. Turn the dial or use arrow keys on the dial. Hold Z to rewind. When paused, fast forward advances one record or a quarter day. When running, it cycles through faster speeds. The next edit or resumed playback replaces future history.
- Drag the sky to pan. Scroll or pinch to zoom. Press R and drag to tilt or turn. V returns to selection. X arms the detonation tool. O hides the interface. H opens the guide.
- Press S to save. Local saves belong to this browser profile and this site origin. They cannot travel between the preview and your own domain. Clearing site data deletes them. Switching scenes or restarting discards unsaved changes. Save before switching.
- On a phone, tap Save to access both saving and loading. Ambient sound is under display settings. Motion-sensitive users who request reduced motion start paused.

## Model and limits

The simulation uses planar leapfrog integration with softened gravity. Distances are compressed and sizes are exaggerated. The displays use sandbox distance units, Earth masses and simulated days. Density changes the displayed collision radius. Temperature affects shading. Orbits estimate motion around one dominant body. The model is illustrative.

Up to 64 massive bodies interact. Light bending, explosions, stellar glow and rings are artistic approximations. Dense swarms, high speeds and fast time settings can produce missed collisions or unstable trajectories. The asteroid belt is decorative. The two galaxy cores attract 2,800 low-cost tracers. History retains up to 500 snapshots, or 180 with galaxy tracers. Saves contain the current state, view and display options. Transient trails, flashes, sound and rewind history are omitted.

All textures are original procedural renders. DM Sans and DM Mono license files are included in assets.
