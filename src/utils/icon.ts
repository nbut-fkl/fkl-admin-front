import * as icons from '@ant-design/icons-vue';
import type { App, Component } from 'vue';

export function registerIcons(app: App) {
  const iconKeys = Object.keys(icons) as (keyof typeof icons)[];
  iconKeys.forEach((key) => {
    const component = icons[key] as Component;
    app.component(key, component);
  });
}

export function getIcons(){
  return Object.keys(icons) as (keyof typeof icons)[];
}