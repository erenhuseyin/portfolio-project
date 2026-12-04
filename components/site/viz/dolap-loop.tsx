import VideoLoop from "./video-loop";

/*
 * Dolap İmalat: recorded from the site's own configurator (carpenter-workshop-website, r3f).
 * Doors closed in 3 finishes → doors open → shelves change → shelf lights → doors close.
 */
export default function DolapLoop() {
  return <VideoLoop url="dolapimalat.com" src="/projects/dolap-imalat/dolap-loop.mp4" poster="/projects/dolap-imalat/dolap-loop.jpg" />;
}
