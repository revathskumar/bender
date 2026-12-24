import Gtk from "gi://Gtk?version=4.0";
import GObject from "gi://GObject";
import type { IListElem } from "./ListElem.js";
import type { ISearchBar } from "./SearchBar.js";

export class ISearchFilter extends Gtk.Filter {
  searchBar: ISearchBar;
  constructor(
    config: Partial<Gtk.Filter.ConstructorProps> = {},
    searchBar: ISearchBar,
  ) {
    super(config);

    this.searchBar = searchBar;
  }

  vfunc_match(item: IListElem | null): boolean {
    let searchText = this.searchBar.getSearchText();
    if (item) {
      const text = item.name + item.label;
      return text.normalize("NFKD").toLowerCase().includes(searchText);
    }
    return false;
  }
}

export const SearchFilter = GObject.registerClass(
  {
    GTypeName: "Filter",
  },
  ISearchFilter,
);
