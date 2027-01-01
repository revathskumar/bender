import Adw from "@girs/adw-1";
import GObject from "gi://GObject";
import Gtk from "@girs/gtk-4.0";
import Gdk from "gi://Gdk";

import type { INavigationPageBaseProps } from "./NavigationPage.js";
import type { IFooter } from "../Footer.js";
import type { ISearchBar } from "../SearchBar.js";
import type { ISearchFilter } from "../SearchFilter.js";
import type { ListView } from "../ContentListView.js";
import type { IPreviewTextBase } from "../PreviewText.js";

import { NavigationPage } from "./NavigationPage.js";
import { Footer } from "../Footer.js";
import { ContentListView } from "../ContentListView.js";
import { SearchBar } from "../SearchBar.js";
import { SearchFilter } from "../SearchFilter.js";
import { PreviewText } from "../PreviewText.js";

export type IListViewPageBaseProps =
  Partial<INavigationPageBaseProps> & {
  };

export class IListViewPageBase extends NavigationPage {
  _toolbarView: Adw.ToolbarView;
  _footer: IFooter;
  _container: Gtk.Box;
  protected _listView: ListView;
  protected _listViewScrollWindow: Gtk.ScrolledWindow;
  _searchBar: ISearchBar;
  _searchFilter: ISearchFilter;
  protected _previewText: IPreviewTextBase

  constructor({ ...navigationPageProps }: IListViewPageBaseProps) {
    super(navigationPageProps);

    this._toolbarView = new Adw.ToolbarView();
    this._footer = new Footer();
    this._toolbarView.add_bottom_bar(this._footer);

    this._container = new Gtk.Box({ orientation: Gtk.Orientation.VERTICAL });

    this._searchBar = new SearchBar();
    this._searchBar.setCallbackForTextEntry(() => {
      this.searchFilter.changed(Gtk.FilterChange.DIFFERENT);
    });
    this._searchFilter = new SearchFilter({}, this.searchBar);

    this._listView = new ContentListView({}, this._searchFilter);

    this._previewText = new PreviewText();

    this._listViewScrollWindow = new Gtk.ScrolledWindow({ hexpand: true, vexpand: true });
    this._listViewScrollWindow.set_child(this._listView);

    this.toolbarView.set_content(this._container);
    this.set_child(this.toolbarView);

    const key_controller = new Gtk.EventControllerKey();
    this.searchBar.entry.add_controller(key_controller);

    key_controller.connect(
      "key-pressed", this.#handleKeyPress.bind(this));
  }

  get toolbarView() {
    return this._toolbarView;
  }

  get footer() {
    return this._footer;
  }

  get container() {
    return this._container;
  }

  get searchBar() {
    return this._searchBar;
  }

  get searchFilter() {
    return this._searchFilter;
  }

  get listView() {
    return this._listView;
  }

  get listViewScrollWindow() {
    return this._listViewScrollWindow;
  }

  get previewText() {
    return this._previewText;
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
}

export const ListViewPage = GObject.registerClass(
  {
    GTypeName: "ListViewPage",
  },
  IListViewPageBase,
);
