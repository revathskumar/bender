import Gtk from "gi://Gtk?version=4.0";
import GObject from "gi://GObject";
import Gdk from "gi://Gdk";
import replaceNonBreakingSpace from "./utils/replaceNonBreakingSpace.js";

type PreviewTextProps =
  Partial<Gtk.Box.ConstructorProps> & {
  };

export class IPreviewTextBase extends Gtk.Box {
  #inputBuffer: Gtk.TextBuffer;
  constructor({ ...props }: PreviewTextProps = {}) {
    super(props);
    const sw = new Gtk.ScrolledWindow({ hexpand: true, vexpand: true });
    const textView = new Gtk.TextView({
      hexpand: true, vexpand: true,
      editable: false,
      marginTop: 5,
      // focusable: false,
      wrapMode: Gtk.WrapMode.WORD
    });
    this.#inputBuffer = textView.get_buffer();

    sw.set_child(textView);
    this.append(sw);
  }

  setText(content: string) {
    let text = content;
    if (text.trim().startsWith("{")) {
      try {
        text = JSON.stringify(JSON.parse(text), null, 4);
      } catch (e) {
        console.debug('parsedJson : catch : ', e);
      }
    }
    text = replaceNonBreakingSpace(text);
    this.#inputBuffer.set_text(text, text.length);
  }
}

export const PreviewText = GObject.registerClass(
  {
    GTypeName: "PreviewText",
  },
  IPreviewTextBase,
);
