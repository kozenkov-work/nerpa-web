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
        {childs.map((child) =>
          child.isCategory ? (
            <Category category={child} onAdd={onAdd} />
          ) : (
            <Block type={child.name} onClick={() => onAdd(child.name)} />
          ),
        )}
      </div>
    </div>
  );
}
