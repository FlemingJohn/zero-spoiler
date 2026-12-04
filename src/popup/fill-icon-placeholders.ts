import { createIcon } from '../ui/icon';
import { ICON_SHAPES, type IconName } from '../ui/icons';

export function fillIconPlaceholders(root: ParentNode): void {
  root.querySelectorAll<HTMLElement>('[data-icon]').forEach((placeholder) => {
    const iconName = placeholder.dataset.icon;
    if (!iconName || !(iconName in ICON_SHAPES)) {
      throw new Error('Unknown icon: ' + iconName);
    }
    const size = Number(placeholder.dataset.iconSize);
    if (!size) {
      throw new Error('Icon ' + iconName + ' needs data-icon-size.');
    }
    const extraClassName = placeholder.dataset.iconClass;
    placeholder.replaceWith(createIcon(iconName as IconName, size, extraClassName));
  });
}
