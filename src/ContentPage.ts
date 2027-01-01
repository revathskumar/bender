import Adw from "@girs/adw-1";
import Gio from "gi://Gio";
import Gtk from "gi://Gtk?version=4.0";
import GObject from "gi://GObject";
import GLib from "gi://GLib";

import type { ListView } from "./ContentListView.js";
import type { ActionsPageBase } from "./ActionsPage.js";
import type { IListViewPageBaseProps } from "./pages/ListViewPage.js";

import replaceNonBreakingSpace from "./utils/replaceNonBreakingSpace.js";
import { ListViewPage } from "./pages/ListViewPage.js";
import { IListElem } from "./ListElem.js";

type ContentPageProps =
  Partial<IListViewPageBaseProps> & {
  };

export class ContentPageBase extends ListViewPage {
  #wrapper: Gtk.Box;
  #totalItemsCount: number = 0;
  #viewStack: Adw.ViewStack;

  constructor({ ...navigationPageProps }: ContentPageProps) {
    super(navigationPageProps);

    const container = new Gtk.Box({ orientation: Gtk.Orientation.VERTICAL });
    this.#wrapper = new Gtk.Box({ orientation: Gtk.Orientation.HORIZONTAL });

    this.#enhanceSearchBar();
    container.append(this.searchBar);

    const content = new Gtk.Box({ orientation: Gtk.Orientation.VERTICAL });


    this.listView.setNotifyPendingCallback(this.#handleItemsChanged.bind(this));
    this.listView.setHandleKeyPress(this.#handleKeyPress.bind(this));
    this.listView.setSelectedItemCallback(this.#handleSelectedItem.bind(this));
    this.listView.connect("activate", this.#handleListViewActivate.bind(this));

    this.listViewScrollWindow.set_child(this.listView);


    const contentContainer = new Gtk.Box({ orientation: Gtk.Orientation.HORIZONTAL, spacing: 5 });
    contentContainer.append(this.listViewScrollWindow);
    contentContainer.append(this.previewText);

    this.#getInput();

    let emptyStatus = new Adw.StatusPage({
      iconName: "system-search",
      title: "No results found",
      description: "Try resetting your search/filter."
    });

    this.#viewStack = new Adw.ViewStack({
      enable_transitions: true,
      transition_duration: 250,
    });
    this.#viewStack.add_named(contentContainer, "list");
    // this.viewStack.add_named(actionsPage, "actions");
    this.#viewStack.add_named(emptyStatus, "empty_status");
    this.#viewStack.set_visible_child_name("list");

    content.append(this.#viewStack);

    this.#wrapper.append(content);

    container.append(this.#wrapper);

    this.toolbarView.set_content(container)
  }
  #handleListViewActivate(widget: ListView, position: number) {
    console.debug("ContentListView : activate ", position);

    const content = widget.getContent(position);
    if (!content) {
      return true;
    }

    // const outWriter = new OutputWriter();
    this.outputWriter.write(replaceNonBreakingSpace(content));

    this.toplevelClose();
  }

  focusSearchBar() {
    this.searchBar.grabFocus();
  }

  activateListItem(index: number) {
    return this.listView.activateItem(index);
  }

  #enhanceSearchBar() {
    this.searchBar.setEscapeCallback(() => {
      this.toplevelClose();
    });

    this.searchBar.setActivitateCallback((source: Gtk.SearchEntry) => {
      this.activateListItem(0);
      this.toplevelClose()
    });
  }

  #getInput() {
    const cli = new Gio.ApplicationCommandLine();
    const inputStream = cli.get_stdin();

    if (inputStream) {
      const outputStream = Gio.MemoryOutputStream.new_resizable();

      outputStream.splice_async(
        inputStream,
        Gio.OutputStreamSpliceFlags.CLOSE_SOURCE |
        Gio.OutputStreamSpliceFlags.CLOSE_TARGET,
        GLib.PRIORITY_DEFAULT,
        null,
        (outputStream, result) => {
          let data;
          let str = "";
          let bytes;

          try {
            outputStream?.splice_finish(result);
            bytes = outputStream?.steal_as_bytes();
          } catch (err) {
            console.debug(err);
            // return;
          }

          data = bytes?.get_data();
          if (data) {
            str = new TextDecoder("utf-8").decode(data);
          }

          let clipboardList = str.split("\n");
          clipboardList.splice(clipboardList.length - 1, 1);
          console.debug(`${clipboardList.length} items found`);

          this.#totalItemsCount = clipboardList.length;
          this.listView.addItems(clipboardList.map(name => ({ name })));
        },
      );
    }
  }

  #handleItemsChanged(count: number) {
    console.debug("handleItemsChanged : stack visible child : ", this.#viewStack.get_visible_child_name(), count);

    this.footer.updateSummaryLabel(count, this.#totalItemsCount);
    if (count === 0) {
      this.#viewStack.set_visible_child_name("empty_status");
      return;
    }
    this.#viewStack.set_visible_child_name("list");

  }

  #handleSelectedItem(source: Gtk.SingleSelection<IListElem>, _pspec: GObject.ParamSpec) {
    // console.debug("handleSelectionChange : ", _pspec.name, source.get_selected_item());

    const item = source.get_selected_item<IListElem>();
    if (item) {
      this.previewText.setText(item.name);
    }
  }

  #handleKeyPress() {
    const navigationView = (this.get_parent() as Adw.NavigationView);
    let actionsPage = navigationView.find_page("actions") as ActionsPageBase | null;
    const item = this.listView.getSelectedItem();
    if (item) {
      actionsPage?.setSelectedItem(item);
    }
    navigationView.push_by_tag("actions");
    console.debug("stack visible child : ", this.#viewStack.get_visible_child_name());
  }
}

export const ContentPage = GObject.registerClass(
  {
    GTypeName: "ContentPage",
  },
  ContentPageBase,
);
