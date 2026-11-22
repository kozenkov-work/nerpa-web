import { useSignal } from "@preact/signals";

import Block from "../Block";

export default function Category({ category, onAdd }) {
  const isHidden = useSignal(category.label ? true : false);
  const childs = Object.keys(category)
    .map((name) => {
      if (["isCategory", "label", "name", "color"].includes(name)) return;

      return {
        ...category[name],
        name: (category.name ? category.name + "-" : "") + name,
      };
    })
    .filter((child) => !!child);

  return (
    <div className="category">
      {category.label && (
        <div
          className={`header ${isHidden.value ? "" : "open"}`}
          style={category.color ? { "--block-color": category.color } : undefined}
          onClick={() => (isHidden.value = !isHidden.value)}
        >
          <div className="icon" />
          <div className="label">{category.label}</div>
        </div>
      )}
      <div className={`childs ${isHidden.value ? "hidden" : ""}`}>
        {childs.map((child) => {
          if (child.isCategory) return <Category key={child.name} category={child} onAdd={onAdd} />;
          const type = child.blockType ?? child.name;
          return <Block key={type} type={type} onClick={() => onAdd(type)} />;
        })}
      </div>
    </div>
  );
}
