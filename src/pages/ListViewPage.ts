import Adw from "@girs/adw-1";
import GObject from "gi://GObject";
import OutputWriter from "../OutputWriter.js";
import Gtk from "@girs/gtk-4.0";
import { NavigationPage, INavigationPageBaseProps } from "./NavigationPage.js";
import { IFooter, Footer } from "../Footer.js";
// import { ListView } from "../ContentListView.js";
// import { ISearchBar } from "../SearchBar.js";
// import { ISearchFilter } from "../SearchFilter.js";

export type IListViewPageBaseProps =
  Partial<INavigationPageBaseProps> & {
  };

export class IListViewPageBase extends NavigationPage {
  _toolbarView: Adw.ToolbarView;
  _footer: IFooter;
  // #listView: ListView;
  // // actionsListView: AListView;
  // #sw: Gtk.ScrolledWindow;
  // // actionsSidebar: IActions | undefined;
  // #wrapper: Gtk.Box;
  // #searchBar: ISearchBar;
  // #searchFilter: ISearchFilter;

  constructor({ ...navigationPageProps }: IListViewPageBaseProps) {
    super(navigationPageProps);

    this._toolbarView = new Adw.ToolbarView();
    this._footer = new Footer();
    this._toolbarView.add_bottom_bar(this._footer);

    this.set_child(this.toolbarView);
  }

  get toolbarView() {
    return this._toolbarView;
  }

  get footer() {
    return this._footer;
  }
}

export const ListViewPage = GObject.registerClass(
  {
    GTypeName: "ListViewPage",
  },
  IListViewPageBase,
);
