import Adw from "@girs/adw-1";
import Gio from "gi://Gio";
import Gtk from "gi://Gtk?version=4.0";
import GObject from "gi://GObject";
import Gdk from "gi://Gdk";
import Pango from "gi://Pango?version=1.0";

import { IListElem, ListElem } from "./ListElem.js";
import { ISearchFilter } from "./SearchFilter.js";

// import OutputWriter from "./OutputWriter.js";
// import replaceNonBreakingSpace from "./utils/replaceNonBreakingSpace.js";

export class ListView extends Gtk.ListView {
  store: Gio.ListStore<IListElem>;
  #selectedIndex: number = 0;
  #keyController: Gtk.EventControllerKey;
  #widgetMap: WeakMap<Gtk.Widget, { content: Gtk.Label; shortcut: Adw.ShortcutLabel }>;

  constructor(
    config: Partial<Gtk.ListView.ConstructorProps> = {},
    searchFilter: ISearchFilter,
  ) {
    super(config);

    this.#widgetMap = new WeakMap();

    this.factory = new Gtk.SignalListItemFactory();
    this.set_factory(this.factory);

    this.factory.connect("setup", this.factorySetup.bind(this));
    this.factory.connect("bind", this.factoryBind.bind(this));

    this.store = new Gio.ListStore({ item_type: ListElem.$gtype });

    const filterModel = new Gtk.FilterListModel({
      model: this.store,
      filter: searchFilter,
      incremental: true,
    });

    this.model = new Gtk.SingleSelection({
      model: filterModel,
    });

    this.model.connect("selection-changed", this.selectionChanged.bind(this));


    this.set_valign(Gtk.Align.FILL);
    this.set_halign(Gtk.Align.FILL);

    this.set_model(this.model);

    // Create a Key Event Controller for the window
    this.#keyController = new Gtk.EventControllerKey();
    this.add_controller(this.#keyController);
  }

  addItems<T = { name: string }>(contentArray: T[] = []) {
    for (let index = 0; index < contentArray.length; index++) {
      const element = contentArray[index];
      this.add(new ListElem(element));
    }
  }

  /**
   * add element to the data model
   * @param elem
   */
  add(elem: IListElem) {
    (this.store as Gio.ListStore)?.append(elem);
  }

  /**
   * Gtk.SignalListItemFactory::setup signal callback (overloaded from parent class)
   * Handles the creation widgets to put in the ListView
   */
  factorySetup(widget: Gtk.ListView, item: Gtk.ListItem) {
    const box = new Gtk.Box({ orientation: Gtk.Orientation.HORIZONTAL });

    item.set_child(box);

    const label = new Gtk.Label({
      xalign: 0,
      halign: Gtk.Align.START,
      hexpand: true,
      ellipsize: Pango.EllipsizeMode.END,
      singleLineMode: true,
      marginStart: 10,
      maxWidthChars: 100,
      wrap: false,
    });
    // label.set_halign(Gtk.Align.START);
    // label.set_hexpand(false);
    // // label.set_ellipsize(Pango)
    // label.set_single_line_mode(true);
    // label.set_margin_start(10);

    const shortcut = new Adw.ShortcutLabel();
    shortcut.set_halign(Gtk.Align.END);
    shortcut.set_margin_end(10);

    this.#widgetMap.set(box, { content: label, shortcut });

    box.append(label);
    box.append(shortcut);
  }

  /**
   * Gtk.SignalListItemFactory::bind signal callback (overloaded from parent class)
   * Handles adding data for the model to the widgets created in setup
   * @param widget
   * @param item
   */
  factoryBind(widget: Gtk.ListView, item: Gtk.ListItem) {
    // get the Gtk.Box stored in the ListItem
    const box = item.get_child() as Gtk.Box;
    // get the model item, connected to current ListItem
    const data = item.get_item() as IListElem;
    const index = item.get_position();

    const widgetMap = this.#widgetMap.get(box);
    if (!widgetMap) {
      console.debug("no WeakMap");
      return;
    }

    const { content, shortcut } = widgetMap;

    if (index < 9) {
      shortcut.set_accelerator(`<Control>${index + 1}`)
    } else if (index === 9) {

      shortcut.set_accelerator(`<Control>0`)
    }

    content?.set_text(data.label || data.name || "");
    content?.set_tooltip_text(data.name || "");

    item.set_child(box);
  }

  activateItem(index: number): IListElem | null {
    console.debug('ContentListView : activateItem ', index);
    const item = this.model?.get_item(index);

    console.debug('ContentListView : activateItem ', item);
    if (item) {
      this.emit('activate', [index]);
      return item as IListElem;
    }
    return null;
  }

  selectionChanged(widget: Gtk.SelectionModel) {
    const selection = widget.get_selection();
    // the the first value in the GtkBitset, that contain the index of the selection in the data model
    // as we use Gtk.SingleSelection, there can only be one ;-)
    const ndx = selection.get_nth(0);
    this.#selectedIndex = ndx;
    console.debug(`Selection changed : ${ndx} : ${widget.is_selected(ndx)}`);
  }

  getSelectedItem(): IListElem | null {
    if (this.#selectedIndex >= 0) {
      return (this.model?.get_item(this.#selectedIndex) as IListElem);
    }
    return null;
  }
  getItem(index: number): IListElem | null {
    return (this.model?.get_item(index) as IListElem);
  }

  getSelectedContent() {
    if (this.#selectedIndex >= 0) {
      return (this.model?.get_item(this.#selectedIndex) as IListElem)?.name;
    }
    return "";
  }

  getContent(index: number) {
    return (this.model?.get_item(index) as IListElem)?.name || "";
  }

  setNotifyPendingCallback(callback: (count: number, pending: number) => void) {
    // with incremental filtering, if we listen to `items-changed` or `notify:n-items`
    // on filter model, the event will trigger before the whole filtering is over
    // and in pending state the count will be zero.
    // this leads to flickering of Empty state.
    // To avoid this flickering and making sure there is no pending items we
    // listen to `notify:pending` and get the count of pending list as well before
    // we set the empty state.
    this.model?.get_model().connect(
      // this.model?.connect(
      // "items-changed",
      "notify::pending",
      this.#handleItemsChanged.bind(this, callback),
    );
  }

  setHandleKeyPress(callback: () => void) {
    this.#keyController.connect(
      "key-pressed",
      this.#handleKeyPress.bind(this, callback),
    );
  }

  #handleItemsChanged(callback: (count: number, pending: number) => void) {
    const count = this.model?.get_n_items();
    const pending = this.model?.get_model().get_pending();
    console.debug(
      "🚀 ~ file: ContentListView.ts:135 ~ handleItemsChanged ~ count:",
      count, pending
    );
    if (typeof callback === "function" && count !== undefined && pending === 0) {
      callback(count, pending);
    }
  }

  #handleKeyPress(
    callback: () => void,
    controller: Gtk.EventControllerKey,
    keyval: number,
  ) {
    console.debug("🚀 ~ file: ContentListView.ts:58 ~ keyval:", keyval);
    console.debug("🚀 ~ file: ContentListView.ts:58 ~ Gdk.KEY_space:", Gdk.KEY_space);
    const item = this.model?.get_item(0)

    if (keyval === Gdk.KEY_Right && typeof callback === "function" && item !== null) {
      callback();
      return true;
    }
    if (keyval === Gdk.KEY_space && typeof callback === "function" && item !== null) {
      console.debug("🚀 ~ file: ContentListView.ts:58 ~ keyval:", keyval);
      callback();
      return true;
    }
    return false;
  }
}

export const ContentListView = GObject.registerClass(
  {
    GTypeName: "ListViewBase",
    Implements: [Gio.ListModel],
  },
  ListView,
);
