import Adw from "@girs/adw-1";
import GObject from "gi://GObject";
import OutputWriter from "../OutputWriter.js";
import Gtk from "@girs/gtk-4.0";

import type { INavigationPageBaseProps } from "./NavigationPage.js";
import type { IFooter } from "../Footer.js";
import type { ISearchBar } from "../SearchBar.js";
import type { ISearchFilter } from "../SearchFilter.js";

import { NavigationPage } from "./NavigationPage.js";
import { Footer } from "../Footer.js";
import { SearchBar } from "../SearchBar.js";
import { SearchFilter } from "../SearchFilter.js";

export type IListViewPageBaseProps =
  Partial<INavigationPageBaseProps> & {
  };

export class IListViewPageBase extends NavigationPage {
  _toolbarView: Adw.ToolbarView;
  _footer: IFooter;
  _container: Gtk.Box;
  // #listView: ListView;
  // // actionsListView: AListView;
  // #sw: Gtk.ScrolledWindow;
  // // actionsSidebar: IActions | undefined;
  // #wrapper: Gtk.Box;
  _searchBar: ISearchBar;
  _searchFilter: ISearchFilter;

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


    this.toolbarView.set_content(this._container);
    this.set_child(this.toolbarView);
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
}

export const ListViewPage = GObject.registerClass(
  {
    GTypeName: "ListViewPage",
  },
  IListViewPageBase,
);
