import Adw from "@girs/adw-1";
// import Gio from "gi://Gio";
import Gtk from "gi://Gtk?version=4.0";
import GObject from "gi://GObject";
import Gdk from "gi://Gdk";
import Pango from "gi://Pango?version=1.0";

import { IListElem, ListElem } from "./ListElem.js";
import { ISearchBar, SearchBar } from "./SearchBar.js";
import { ISearchFilter, SearchFilter } from "./SearchFilter.js";
// import { ActionsListView, AListView } from "./ActionsListView.js";
import Configuration from "./Configuration.js";
import OutputWriter from "./OutputWriter.js";
import { ContentListView, ListView } from "./ContentListView.js";

import replaceNonBreakingSpace from "./utils/replaceNonBreakingSpace.js";
import TextTransformer from "./TextTransformer.js";
import { Footer } from "./Footer.js";
import type { AppWindowBase } from "./AppWindow.js";
import type { IPreviewTextBase } from "./PreviewText.js";
import { PreviewText } from "./PreviewText.js";

type ActionsPageProps =
  Partial<Adw.NavigationPage.ConstructorProps> & {
    configuration: Configuration,
    outputWriter: OutputWriter,
    textTransformer: TextTransformer
  };

export class ActionsPageBase extends Adw.NavigationPage {
  #configuration: Configuration;
  #outputWriter: OutputWriter;
  #textTransformer: TextTransformer;
  // wrapper: Gtk.Box;
  searchBar: ISearchBar;
  searchFilter: ISearchFilter;
  // actionsListView: AListView;
  actionsListView: ListView;
  #selectedItem?: IListElem;
  #selectedText: Gtk.Label;
  #previewText: IPreviewTextBase;
  constructor({ configuration, outputWriter, textTransformer, ...navigationPageProps }: ActionsPageProps) {
    super(navigationPageProps);
    // console.debug('ActionsPageBase : ', props.configuration);

    this.#configuration = configuration;
    this.#outputWriter = outputWriter;
    this.#textTransformer = textTransformer;

    const toolbarView = new Adw.ToolbarView();
    const footer = new Footer();
    toolbarView.add_bottom_bar(footer);

    const container = new Gtk.Box({ orientation: Gtk.Orientation.VERTICAL });
    const contentRow = new Gtk.Box({
      orientation: Gtk.Orientation.HORIZONTAL,
      spacing: 5,
      marginTop: 5,
      marginStart: 10,
      marginEnd: 5,
      marginBottom: 5,
    });

    // this.searchFilter = new SearchFilter({}, this.searchBar);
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
      // marginEnd: 5,
    });

    contentRow.append(image);
    contentRow.append(this.#selectedText);
    container.append(contentRow);

    this.searchBar = this.#buildSearchBar();
    container.append(this.searchBar);
    this.searchFilter = new SearchFilter({}, this.searchBar);

    // const content = new Gtk.Box({ orientation: Gtk.Orientation.VERTICAL });
    // content.set_margin_bottom(15);
    // content.set_margin_top(15);
    // content.set_margin_end(15);
    // content.set_margin_start(15);


    // this.actionsListView = new ActionsListView({}, this.searchFilter);
    this.actionsListView = new ContentListView({}, this.searchFilter);
    // this.actionsListView.setItemsChangedCallback(this.#handleItemsChanged.bind(this));
    // this.actionsListView.setHandleKeyPress(this.#handleKeyPress.bind(this));
    this.actionsListView.connect("activate", this.#handleListViewActivate.bind(this));

    this.#getConfig();

    const sw = new Gtk.ScrolledWindow();
    sw.set_hexpand(true);
    sw.set_vexpand(true);
    sw.set_child(this.actionsListView);
    // sw.set_margin_bottom(15);
    // sw.set_margin_top(15);
    // sw.set_margin_end(15);
    // sw.set_margin_start(15);

    this.connect("showing", this.#handleShowing.bind(this));
    this.connect("shown", this.#handleShown.bind(this));

    const contentContainer = new Gtk.Box({ orientation: Gtk.Orientation.HORIZONTAL, spacing: 5 });
    this.#previewText = new PreviewText();
    contentContainer.append(sw);
    contentContainer.append(this.#previewText);

    container.append(contentContainer);

    toolbarView.set_content(container)
    this.set_child(toolbarView);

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
      this.actionsListView.grab_focus();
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

    // const outWriter = new OutputWriter();
    this.#outputWriter.write(replaceNonBreakingSpace(content));

    const toplevel = this.get_native();
    if (toplevel instanceof Gtk.Window) {
      toplevel.close();
    }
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
    return this.actionsListView.activateItem(index);
  }

  #buildSearchBar() {
    const searchBar = new SearchBar({
      escape_callback: () => {
        const navigationView = (this.get_parent() as Adw.NavigationView);
        // let actionsPage = navigationView.find_page("actions");
        navigationView.pop();
      },
      activate_callback: (source: Gtk.SearchEntry) => {
        this.activateListItem(0);
        const toplevel = this.get_native();
        if (toplevel instanceof Gtk.Window) {
          toplevel.close();
        }
      }
    });
    // searchBar.setCapture(this);
    searchBar.setCallbackForTextEntry(() => {
      this.searchFilter.changed(Gtk.FilterChange.DIFFERENT);
    });
    return searchBar;
  }

  #getConfig() {
    (async () => {
      try {
        const config = await this.#configuration.getContents();
        this.actionsListView.addItems(config.actions);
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
