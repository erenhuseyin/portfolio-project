type Props = {
  /** Section order on the page, e.g. "01". */
  index: string;
  title: string;
  id: string;
};

export default function SectionHeading({ index, title, id }: Props) {
  return (
    <div className="mb-10 flex items-baseline gap-4">
      <span className="font-plex-mono text-sm text-bp-accent">{index}</span>
      <h2 id={id} className="text-3xl font-semibold tracking-[-0.02em] sm:text-4xl">
        {title}
      </h2>
      <span aria-hidden className="h-px flex-1 translate-y-[-0.35em] bg-bp-line" />
    </div>
  );
}
