// A page of text. sections: [[heading, paragraph, paragraph, ...]]
const Article = ({ title, intro, sections }) => (
  <article className="page max-w-3xl">
    <h1 className="text-3xl">{title}</h1>
    {intro && <p className="mt-3 text-lg text-muted">{intro}</p>}
    {sections.map(([heading, ...paragraphs]) => (
      <section key={heading} className="mt-9">
        <h2 className="mb-2 text-xl">{heading}</h2>
        {paragraphs.map((text) => <p key={text} className="mt-2 leading-relaxed">{text}</p>)}
      </section>
    ))}
  </article>
);

export default Article;
