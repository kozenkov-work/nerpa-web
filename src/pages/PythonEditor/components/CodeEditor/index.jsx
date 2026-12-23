import { useLayoutEffect, useRef } from "preact/hooks";
import { CodePreview, useHighlighting } from "./CodePreview.jsx";
import { SourceMenu } from "./SourceMenu.jsx";
import { editIndentation } from "./textEditing.js";
import { useCompletion } from "./useCompletion.js";
import { useSourceMenu } from "./useSourceMenu.js";

export function CodeDocument({ filename, source, sourceField, readOnly, errorLine, onEdit, onSave, onRequestSave }) {
  const code = useRef(null);
  const preview = useRef(null);
  const gutter = useRef(null);
  const highlighting = useHighlighting(source);
  const updateSource = (field) => onEdit(field.value);
  const hints = useCompletion(sourceField, updateSource);
  const { completion, activeOption, closeCompletion, openCompletion } = hints;
  const menu = useSourceMenu(sourceField, updateSource, closeCompletion);

  function syncScroll() {
    const field = sourceField.current;
    preview.current.style.transform = `translate(${-field.scrollLeft}px, ${-field.scrollTop}px)`;
    gutter.current.style.transform = `translateY(${-field.scrollTop}px)`;
    code.current.style.setProperty("--editor-scroll-top", `${field.scrollTop}px`);
    hints.positionCompletion(field);
  }

  useLayoutEffect(syncScroll, []);

  function handleKey(event) {
    if (event.isComposing) return;
    if ((event.ctrlKey || event.metaKey) && !event.altKey && event.code === "KeyS") {
      event.preventDefault();
      onRequestSave();
      return;
    }
    if (readOnly || hints.handleKey(event)) return;
    if (editIndentation(event, source, highlighting.ranges)) {
      updateSource(event.currentTarget);
      closeCompletion();
      syncScroll();
    }
  }

  return (
    <div className="python-editor-document">
      <div className="python-editor-gutter" aria-hidden="true"><pre ref={gutter}>{highlighting.lineNumbers}</pre></div>
      <div className="python-editor-code" ref={code}>
        {errorLine !== null && (
          <div className="python-editor-error-line" aria-hidden="true" style={{ "--error-line": errorLine - 1 }} />
        )}
        <CodePreview highlighting={highlighting} preview={preview} />
        <textarea
          ref={sourceField}
          className="python-editor-source"
          aria-label={filename}
          aria-autocomplete="list"
          aria-controls={completion ? "python-completions" : undefined}
          aria-activedescendant={completion ? `python-completion-${activeOption}` : undefined}
          readOnly={readOnly}
          spellcheck={false}
          autoCapitalize="off"
          autoComplete="off"
          wrap="off"
          value={source}
          onInput={(event) => {
            updateSource(event.currentTarget);
            if (!event.isComposing) openCompletion(event.currentTarget);
          }}
          onCompositionStart={closeCompletion}
          onCompositionEnd={(event) => { if (!readOnly) openCompletion(event.currentTarget); }}
          onPointerDown={closeCompletion}
          onSelect={(event) => {
            const { selectionStart, selectionEnd } = event.currentTarget;
            if (completion && (selectionStart !== selectionEnd || selectionStart !== completion.offset)) closeCompletion();
          }}
          onKeyDown={handleKey}
          onContextMenu={menu.openSourceMenu}
          onScroll={syncScroll}
          onBlur={() => { closeCompletion(); onSave(); }}
        />
        {menu.sourceMenu && <SourceMenu menu={menu.sourceMenu} onClose={menu.closeSourceMenu} onAction={menu.runSourceAction} />}
        {completion && (
          <ul id="python-completions" ref={hints.completionList} className="python-editor-completions"
            role="listbox" aria-label="Подсказки Python">
            {completion.options.map(({ name, kind }, index) => (
              <li key={name} id={`python-completion-${index}`} role="option"
                aria-selected={index === activeOption}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => hints.acceptCompletion(sourceField.current, index)}>
                <span>{name}</span>
                <small>{kind}</small>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
