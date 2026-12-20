import Gio from "gi://Gio";
import GObject from "gi://GObject";

type ListElemProps = {
  name: string;
  label?: string;
  action?: string;
}

/** custom data element for a ListView model (Must be based on GObject) */
export class IListElem extends GObject.Object {
  name = "";
  label = "";
  action?: string;

  constructor({ name = "", label, action }: ListElemProps) {
    super();
    this.name = name;
    this.label = label || name.substring(0, 80);
    this.action = action;
  }

  _repr() {
    return `ListElem(name: ${this.name})`;
  }
}

export const ListElem = GObject.registerClass(
  {
    GTypeName: "ListElem",
    Implements: [Gio.ListModel],
  },
  IListElem,
);
