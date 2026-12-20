import Adw from "@girs/adw-1";
import Gio from "gi://Gio";
import Gtk from "gi://Gtk?version=4.0";
import GObject from "gi://GObject";
import GLib from "gi://GLib";

import { ContentListView, ListView } from "./ContentListView.js";
import { ISearchBar, SearchBar } from "./SearchBar.js";
import { ISearchFilter, SearchFilter } from "./SearchFilter.js";
import { Footer, IFooter } from "./Footer.js";
import Configuration from "./Configuration.js";
import OutputWriter from "./OutputWriter.js";
import replaceNonBreakingSpace from "./utils/replaceNonBreakingSpace.js";
import { ActionsPage, ActionsPageBase } from "./ActionsPage.js";

type ContentPageProps =
  Partial<Adw.NavigationPage.ConstructorProps> & {
    configuration: Configuration,
    outputWriter: OutputWriter,
  };


export class ContentPageBase extends Adw.NavigationPage {
  #configuration: Configuration;
  #outputWriter: OutputWriter;
  #listView: ListView;
  // actionsListView: AListView;
  #sw: Gtk.ScrolledWindow;
  // actionsSidebar: IActions | undefined;
  #wrapper: Gtk.Box;
  #searchBar: ISearchBar;
  #searchFilter: ISearchFilter;
  #footer: IFooter;
  #totalItemsCount: number = 0;
  #viewStack: Adw.ViewStack;

  constructor({ configuration, outputWriter, ...navigationPageProps }: ContentPageProps) {
    super(navigationPageProps);
    console.debug('ContentPageBase : ', configuration);

    this.#configuration = configuration;
    this.#outputWriter = outputWriter;

    const toolbarView = new Adw.ToolbarView();
    this.#footer = new Footer();
    toolbarView.add_bottom_bar(this.#footer);

    const container = new Gtk.Box({ orientation: Gtk.Orientation.VERTICAL });
    this.#wrapper = new Gtk.Box({ orientation: Gtk.Orientation.HORIZONTAL });

    this.#searchBar = this.#buildSearchBar();
    container.append(this.#searchBar);
    this.#searchFilter = new SearchFilter({}, this.#searchBar);

    const content = new Gtk.Box({ orientation: Gtk.Orientation.VERTICAL });

    this.#getInput();

    this.#listView = new ContentListView({}, this.#searchFilter);
    this.#listView.setNotifyPendingCallback(this.#handleItemsChanged.bind(this));
    this.#listView.setHandleKeyPress(this.#handleKeyPress.bind(this));
    this.#listView.connect("activate", this.#handleListViewActivate.bind(this));

    this.#sw = new Gtk.ScrolledWindow();
    this.#sw.set_hexpand(true);
    this.#sw.set_vexpand(true);
    this.#sw.set_child(this.#listView);

    let emptyStatus = new Adw.StatusPage({
      iconName: "system-search",
      title: "No results found",
      description: "Try resetting your search/filter."
    });

    this.#viewStack = new Adw.ViewStack({
      enable_transitions: true,
      transition_duration: 250,
    });
    this.#viewStack.add_named(this.#sw, "list");
    // this.viewStack.add_named(actionsPage, "actions");
    this.#viewStack.add_named(emptyStatus, "empty_status");
    this.#viewStack.set_visible_child_name("list");

    content.append(this.#viewStack);

    this.#wrapper.append(content);

    container.append(this.#wrapper);

    toolbarView.set_content(container)
    this.set_child(toolbarView);
  }
  #handleListViewActivate(widget: ListView, position: number) {
    console.debug("ContentListView : activate ", position);

    const content = widget.getContent(position);
    if (!content) {
      return true;
    }

    // const outWriter = new OutputWriter();
    this.#outputWriter.write(replaceNonBreakingSpace(content));

    const toplevel = this.get_native();
    if (toplevel instanceof Gtk.Window) {
      toplevel.close();
    }
  }

  focusSearchBar() {
    this.#searchBar.grabFocus();
  }

  activateListItem(index: number) {
    return this.#listView.activateItem(index);
  }

  #buildSearchBar() {
    const searchBar = new SearchBar({
      escape_callback: () => {
        const toplevel = this.get_native();
        if (toplevel instanceof Gtk.Window) {
          toplevel.close();
        }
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
      this.#searchFilter.changed(Gtk.FilterChange.DIFFERENT);
    });
    return searchBar;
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
          this.#listView.addItems(clipboardList.map(name => ({ name })));
        },
      );
    }
  }

  #handleItemsChanged(count: number) {
    console.debug("handleItemsChanged : stack visible child : ", this.#viewStack.get_visible_child_name(), count);

    this.#footer.updateSummaryLabel(count, this.#totalItemsCount);
    if (count === 0) {
      this.#viewStack.set_visible_child_name("empty_status");
      return;
    }
    this.#viewStack.set_visible_child_name("list");

  }

  #handleKeyPress() {
    const navigationView = (this.get_parent() as Adw.NavigationView);
    let actionsPage = navigationView.find_page("actions") as ActionsPageBase | null;
    const item = this.#listView.getSelectedItem();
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
