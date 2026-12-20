import Adw from "@girs/adw-1";
import GObject from "gi://GObject";
import OutputWriter from "../OutputWriter.js";
import Gtk from "@girs/gtk-4.0";
// import { ListView } from "../ContentListView.js";
// import { ISearchBar } from "../SearchBar.js";
// import { ISearchFilter } from "../SearchFilter.js";

export type INavigationPageBaseProps =
  Partial<Adw.NavigationPage.ConstructorProps> & {
    outputWriter: OutputWriter,
  };

export class INavigationPageBase extends Adw.NavigationPage {
  _outputWriter: OutputWriter;
  // #listView: ListView;
  // // actionsListView: AListView;
  // #sw: Gtk.ScrolledWindow;
  // // actionsSidebar: IActions | undefined;
  // #wrapper: Gtk.Box;
  // #searchBar: ISearchBar;
  // #searchFilter: ISearchFilter;

  constructor({ outputWriter, ...navigationPageProps }: INavigationPageBaseProps) {
    super(navigationPageProps);

    this._outputWriter = outputWriter;

  }

  get outputWriter() {
    return this._outputWriter;
  }

  toplevelClose() {
    const toplevel = this.get_native();
    if (toplevel instanceof Gtk.Window) {
      toplevel.close();
    }
  }

}

export const NavigationPage = GObject.registerClass(
  {
    GTypeName: "NavigationPage",
  },
  INavigationPageBase,
);
