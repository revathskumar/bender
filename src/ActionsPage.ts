import Adw from "@girs/adw-1";
// import Gio from "gi://Gio";
import Gtk from "gi://Gtk?version=4.0";
import GObject from "gi://GObject";
import Gdk from "gi://Gdk";
import Pango from "gi://Pango?version=1.0";

import type { IListElem } from "./ListElem.js";
import type { ListView } from "./ContentListView.js";

import Configuration from "./Configuration.js";
import { ContentListView } from "./ContentListView.js";
import replaceNonBreakingSpace from "./utils/replaceNonBreakingSpace.js";
import TextTransformer from "./TextTransformer.js";
import type { AppWindowBase } from "./AppWindow.js";
import type { IPreviewTextBase } from "./PreviewText.js";
import { PreviewText } from "./PreviewText.js";
import type { IListViewPageBaseProps } from "./pages/ListViewPage.js";
import { ListViewPage } from "./pages/ListViewPage.js";

type ActionsPageProps =
  Partial<IListViewPageBaseProps> & {
    configuration: Configuration,
    textTransformer: TextTransformer
  };

export class ActionsPageBase extends ListViewPage {
  #configuration: Configuration;
  #textTransformer: TextTransformer;
  #selectedItem?: IListElem;
  #selectedText: Gtk.Label;
  #previewText: IPreviewTextBase;
  constructor({ configuration, textTransformer, ...navigationPageProps }: ActionsPageProps) {
    super(navigationPageProps);
    // console.debug('ActionsPageBase : ', props.configuration);

    this.#configuration = configuration;
    this.#textTransformer = textTransformer;

    const contentRow = new Gtk.Box({
      orientation: Gtk.Orientation.HORIZONTAL,
      spacing: 5,
      marginTop: 5,
      marginStart: 10,
      marginEnd: 5,
      marginBottom: 5,
    });

    this.#selectedText = new Gtk.Label({
      label: ``,
      hexpand: true,
      halign: Gtk.Align.START,
      ellipsize: Pango.EllipsizeMode.END,
    });

    const image = new Gtk.Image({
      icon_name: 'com.revathskumar.bender-symbolic',
      pixel_size: 24,
      accessible_role: Gtk.AccessibleRole.PRESENTATION,
    });

    contentRow.append(image);
    contentRow.append(this.#selectedText);
    this.container.append(contentRow);

    this.#enhanceSearchBar();

    this.container.append(this.searchBar);

    this.listView.connect("activate", this.#handleListViewActivate.bind(this));

    this.#getConfig();

    this.connect("showing", this.#handleShowing.bind(this));
    this.connect("shown", this.#handleShown.bind(this));

    const contentContainer = new Gtk.Box({ orientation: Gtk.Orientation.HORIZONTAL, spacing: 5 });
    this.#previewText = new PreviewText();
    contentContainer.append(this.listViewScrollWindow);
    contentContainer.append(this.#previewText);

    this.container.append(contentContainer);

    const key_controller = new Gtk.EventControllerKey();
    this.searchBar.entry.add_controller(key_controller);

    key_controller.connect(
      "key-pressed", this.#handleKeyPress.bind(this));
  }

  #handleShown() {
    this.focusSearchBar();
  }

  #handleKeyPress(source: Gtk.EventControllerKey, keyval: number, keycode: number, state: Gdk.ModifierType) {
    console.debug('entry key-press')
    if (keyval === Gdk.KEY_Down) {
      // hack to bring focus to listview when text view on right side
      this.listView.grab_focus();
      return true;
    }
    return false;
  }

  #handleShowing() {
    console.debug("ActionsPage showing");
    // this.#input.set_text
    if (!this.#selectedItem) {
      return;
    }
    this.#previewText.setText(this.#selectedItem.name);
  }

  #handleListViewActivate(widget: ListView, position: number) {
    console.debug("ContentListView : activate ", typeof position);

    const item = widget.getItem(position);
    if (!item || !this.#selectedItem) {
      return true;
    }
    const content = this.#textTransformer.transform(this.#selectedItem.name, item as ConfigAction);

    this.outputWriter.write(replaceNonBreakingSpace(content));

    this.toplevelClose();
  }

  focusSearchBar() {
    this.searchBar.grabFocus();
  }

  setSelectedItem(item: IListElem) {
    this.#selectedItem = item;
    this.#selectedText.set_text(item.name);
  }

  activateListItem(index: number) {
    console.debug('Actions activateListItem ', index);
    return this.listView.activateItem(index);
  }

  #enhanceSearchBar() {
    this.searchBar.setEscapeCallback(() => {
      const navigationView = (this.get_parent() as Adw.NavigationView);
      // let actionsPage = navigationView.find_page("actions");
      navigationView.pop();
    });

    this.searchBar.setActivitateCallback((source: Gtk.SearchEntry) => {
      this.activateListItem(0);
      this.toplevelClose()
    });
  }

  #getConfig() {
    (async () => {
      try {
        const config = await this.#configuration.getContents();
        this.listView.addItems(config.actions);
      } catch (err: unknown) {
        let errMessage = "";
        if (err instanceof Error) {
          errMessage = err.message || "";
        }
        const toplevel = this.get_native() as AppWindowBase | null;
        if (toplevel) {
          toplevel.banner.set_title("Error in parsing config" + (errMessage ? ": " + errMessage : ""));
          toplevel.banner.set_revealed(true);
        }
        console.debug("Exception in ActionsPage getConfig");
        console.debug(err);
      }
    })();
  }
}

export const ActionsPage = GObject.registerClass(
  {
    GTypeName: "ActionsPage",
  },
  ActionsPageBase,
);
