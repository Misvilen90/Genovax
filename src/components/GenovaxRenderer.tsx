import React from "react";

export interface UINode {
  id: string;
  type: string;
  className: string;
  content?: string;
  children?: UINode[];
}

interface GenovaxRendererProps {
  node: UINode;
}

export default function GenovaxRenderer({ node }: GenovaxRendererProps) {
  const { id, type, className, content, children } = node;

  const renderedChildren = children?.map((child) => (
    <GenovaxRenderer key={child.id} node={child} />
  ));

  switch (type) {
    case "button":
      return (
        <button id={id} className={className}>
          {content}
          {renderedChildren}
        </button>
      );
    case "p":
      return (
        <p id={id} className={className}>
          {content}
          {renderedChildren}
        </p>
      );
    case "span":
      return (
        <span id={id} className={className}>
          {content}
          {renderedChildren}
        </span>
      );
    case "h1":
      return (
        <h1 id={id} className={className}>
          {content}
          {renderedChildren}
        </h1>
      );
    case "h2":
      return (
        <h2 id={id} className={className}>
          {content}
          {renderedChildren}
        </h2>
      );
    case "h3":
      return (
        <h3 id={id} className={className}>
          {content}
          {renderedChildren}
        </h3>
      );
    case "ul":
      return (
        <ul id={id} className={className}>
          {renderedChildren}
        </ul>
      );
    case "li":
      return (
        <li id={id} className={className}>
          {content}
          {renderedChildren}
        </li>
      );
    case "img":
      return <img id={id} className={className} src={content} alt="" />;
    case "input":
      return (
        <input
          id={id}
          className={className}
          placeholder={content}
          readOnly
        />
      );
    case "section":
      return (
        <section id={id} className={className}>
          {content}
          {renderedChildren}
        </section>
      );
    case "article":
      return (
        <article id={id} className={className}>
          {content}
          {renderedChildren}
        </article>
      );
    case "div":
    default:
      return (
        <div id={id} className={className}>
          {content}
          {renderedChildren}
        </div>
      );
  }
}
