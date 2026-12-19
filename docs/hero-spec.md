# KŌTAI home hero spec (video hero, replaces the spine)

## Concept
One full-height hero (100dvh) on the home page. A looping space video
fills the screen. Centred copy: a two-line headline, a one-line
subtitle and two buttons. One caption pill near the bottom. Our
existing header and footer stay. At the video's loop point, a black
overlay gently darkens and lifts, so the restart never shows as a cut.

## Copy
- H1 line 1: "From your city"
- H1 line 2: "to the cosmos."
- Subtitle: "An AI team that turns NASA and ISRO data into answers you can trust."
- Primary button: "Ask KŌTAI" → /ask
- Ghost button: "How it works" → /how-it-works
- Caption pill: "Every number, verified."

## Layers (back to front)
1. Section background: var(--ink)
2. <video>: absolute, inset 0, object-fit cover, opacity 1. No blur,
   scale, filter or fade-in.
3. Seam overlay: absolute, inset 0, z 1, black, opacity 0,
   pointer-events none, aria-hidden. Sits ABOVE the video and BELOW the
   text.
4. Copy and caption: z 2.
No scrim, vignette, grain, glow blobs or stars on the hero. Text stays
readable through text-shadow only.

## Sizes
- Copy block: max-width 900px, centred, padding-top 100px (clears the
  navbar).
- H1: var(--font-display), weight 400, clamp(46px, 8vw, 104px),
  line-height 0.94, letter-spacing -0.045em, two display:block spans
  (never <br>), text-shadow 0 8px 60px rgba(0,0,0,.8), 0 2px 6px
  rgba(0,0,0,.65).
- Subtitle: Geist, clamp(15px, 1.5vw, 19px), line-height 1.5,
  max-width 620px, margin-top 22px, text-shadow 0 3px 22px rgba(0,0,0,.7).
- Buttons row: margin-top 34px, gap 16px, centred, wraps.
  - Primary: 17px/600, padding 15px 34px, radius 14px, background
    var(--starlight), dark text, hover background var(--twilight-lilac).
  - Ghost: same size, translucent dark background, 1px border white at
    40%, hover white at 14%.
- Caption pill: absolute, bottom 54px, centred, padding 13px 34px,
  radius 16px, 1px border white at 18%, translucent dark background,
  clamp(15px, 1.5vw, 20px).
- Any shadow or translucent value must come from CSS variables or
  Tailwind opacity utilities, never a raw hex in the component.

## Video
- src "/hero.mp4". Until that file exists, use
  https://media.kolpusites.com/earth/earth_compressed.mp4 with a TODO.
- Attributes: autoplay, loop, muted, playsInline, preload auto,
  aria-hidden, tabIndex -1. Also set muted and defaultMuted in JS.
- Call play() on mount and on canplay, ignoring rejections. On ended,
  reset to 0 and play. On visibilitychange, play again if paused.

## Seam fader (the key detail)
A requestAnimationFrame loop reads video.currentTime every frame and
sets the overlay's opacity. No CSS transition.
- MAX = 0.38 (never exceeded)
- fadeWindow = min(0.35, duration * 0.08) seconds
- If remaining time < fadeWindow: opacity = MAX * (1 - remaining/fadeWindow)^2
- Else if currentTime < fadeWindow: opacity = MAX * (1 - currentTime/fadeWindow)^2
- Otherwise 0. If duration is not a finite number yet, keep 0.
- Never write currentTime from this loop. Cancel the loop on unmount.

## Entrance (runs once)
Using Motion or CSS:
- H1 lines rise 18px and fade in (760ms, delays 90ms and 180ms)
- Subtitle rises (700ms, 300ms delay)
- Buttons settle up 10px from 96.5% scale (640ms, 400ms delay)
- Caption fades in (700ms, 520ms delay)
Easing cubic-bezier(.22,1,.36,1). The video itself has no entrance.

## Responsive
- Under 640px: copy padding 88px 20px 56px, buttons share the row
  (flex 1), caption bottom 34px.
- Under 380px: caption 14px.
- The H1 is always exactly two lines, from 320px to 2560px. No
  horizontal scroll at any width.

## Reduced motion
No entrance animation. Pause the video on its first frame. Overlay
stays at 0 and the loop is cancelled. No hover transitions.

## Accessibility
Visible focus ring (2px var(--twilight-lilac), offset 3px) on the
buttons. The video and overlay are hidden from screen readers and
can't be focused.

## Checks
Build passes. Screenshots at 1440x900 and 390x844. The seam overlay
never goes above 0.38 and reads 0 in the middle of the clip.
