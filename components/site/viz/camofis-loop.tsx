import VideoLoop from "./video-loop";

/*
 * Camofis: the /tasarla pergola designer, recorded by driving the live page's own controls frame by frame.
 * Wood-pattern frame, open sides → sliding glass added → glass opens/closes → roof opens/closes → anthracite frame → LED (dusk),
 * then back in reverse. The awning was recolored to gray-brown for this recording only (the site default is near-white).
 */
export default function CamofisLoop() {
  return <VideoLoop url="camofis.netlify.app/tasarla" src="/projects/camofis/camofis-loop.mp4" poster="/projects/camofis/camofis-loop.jpg" />;
}
