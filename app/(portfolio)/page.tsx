import Contact from "@/components/site/contact";
import Experience from "@/components/site/experience";
import Hero from "@/components/site/hero";
import Projects from "@/components/site/projects";
import Skills from "@/components/site/skills";

export default function Home() {
  return (
    <main className="mx-auto min-h-[80vh] max-w-site px-5 pb-24 sm:px-8">
      <Hero />
      <Experience />
      <Skills />
      <Projects />
      <Contact />
    </main>
  );
}
