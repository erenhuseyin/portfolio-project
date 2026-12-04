import VideoLoop from "./video-loop";

/*
 * Sandalye Tasarla: the home-page showcase of design-chair (r3f), recorded from its own scene.
 * Nordik → Klasik → Metro → Bistro → Kolçaklı, each turning a full 360° before cross-fading to the next.
 */
export default function ChairLoop() {
  return (
    <VideoLoop url="sandalyetasarla.netlify.app" src="/projects/sandalye-tasarla/chair-loop.mp4" poster="/projects/sandalye-tasarla/chair-loop.jpg" />
  );
}
