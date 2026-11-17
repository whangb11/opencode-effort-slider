/** @jsxImportSource @opentui/solid */
import { MouseButton, TextAttributes, type MouseEvent, type TextRenderable } from "@opentui/core";
import { useTerminalDimensions } from "@opentui/solid";
import { Plugin } from "@opencode/plugin/tui";
import { For, Show, createEffect, createMemo, createSignal, on } from "solid-js";
import {
  blockCells,
  buildStops,
  indexAtX,
  normalizeCurrentVariant,
  resolveActiveIndex,
  shouldShow,
} from "./slider.ts";

type FooterInput = {
  readonly mode: "normal" | "shell";
  readonly showDetails: boolean;
  readonly sessionID?: string;
};

function EffortSlider(props: { context: Plugin.Context; input: FooterInput }) {
  const dims = useTerminalDimensions();
  const [preview, setPreview] = createSignal<number | undefined>(undefined);
  const [dragging, setDragging] = createSignal(false);
  let track: TextRenderable | undefined;

  const model = () => props.context.ui.model.current();
  const variants = () => props.context.ui.model.variant.list();
  const currentVariant = createMemo(() => normalizeCurrentVariant(model()?.variant));
  const stops = createMemo(() => buildStops(variants()));
  const active = createMemo(() => resolveActiveIndex(stops(), currentVariant(), preview()));
  // Reserve the widest label (plus its leading space) so previewing a shorter
  // stop never reflows the footer and moves the track out from under the pointer.
  const labelWidth = createMemo(
    () => stops().reduce((width, stop) => Math.max(width, stop.label.length + 1), 1),
  );

  const shown = createMemo(
    () =>
      shouldShow({
        width: dims().width,
        mode: props.input.mode,
        hasModel: !!model(),
        variants: variants(),
        currentVariant: currentVariant(),
      }) && active() !== null,
  );

  // Discard a stale preview when the selection or the stop list changes, so a
  // drag started on one model can never be committed to another.
  createEffect(
    on(
      () => [model()?.providerID, model()?.modelID, model()?.variant, variants().join("\u0000")] as const,
      () => {
        setPreview(undefined);
        setDragging(false);
      },
      { defer: true },
    ),
  );

  // Hiding mid-interaction must not leave a committed-on-show preview behind.
  createEffect(() => {
    if (!shown()) {
      setPreview(undefined);
      setDragging(false);
    }
  });

  function indexFromEvent(event: MouseEvent): number {
    const count = stops().length;
    return indexAtX(event.x, track?.screenX ?? 0, track?.width ?? count, count);
  }

  function begin(event: MouseEvent) {
    if (event.button !== MouseButton.LEFT || !shown()) return;
    event.preventDefault();
    event.stopPropagation();
    setDragging(true);
    setPreview(indexFromEvent(event));
  }

  function move(event: MouseEvent) {
    if (!dragging()) return;
    event.stopPropagation();
    setPreview(indexFromEvent(event));
  }

  function finish(event: MouseEvent) {
    if (!dragging()) return;
    event.preventDefault();
    event.stopPropagation();

    const index = preview();
    setDragging(false);
    setPreview(undefined);
    if (index === undefined) return;

    const stop = stops()[index];
    if (!stop) return;

    const ok = props.context.ui.model.variant.set(stop.value);
    if (ok === false) {
      props.context.ui.toast.show({
        title: "Effort slider",
        message: "当前模型不支持该思维强度档位",
        variant: "warning",
      });
    }
  }

  return (
    <Show when={shown()}>
      <box flexDirection="row" gap={1} flexShrink={0} marginLeft={2}>
        <text
          ref={(el: TextRenderable) => (track = el)}
          wrapMode="none"
          flexShrink={0}
          selectable={false}
          onMouseDown={begin}
          onMouseDrag={move}
          onMouseDragEnd={finish}
          onMouseUp={finish}
        >
          <For each={blockCells(stops().length, active() ?? 0)}>
            {(cell) => (
              <span
                style={{
                  fg: cell.filled
                    ? props.context.theme.text.feedback.warning.base
                    : props.context.theme.text.muted,
                }}
              >
                {cell.glyph}
              </span>
            )}
          </For>
        </text>
        <text
          fg={props.context.theme.text.feedback.warning.base}
          attributes={TextAttributes.BOLD}
          wrapMode="none"
          width={labelWidth()}
          flexShrink={0}
          selectable={false}
        >
          {` ${stops()[active() ?? 0]?.label ?? "default"}`}
        </text>
      </box>
    </Show>
  );
}

export default Plugin.define({
  id: "effort-slider",
  setup(context) {
    const dispose = context.ui.slot({
      append: "prompt.footer",
      render: (input) => <EffortSlider context={context} input={input} />,
    });

    return dispose;
  },
});
