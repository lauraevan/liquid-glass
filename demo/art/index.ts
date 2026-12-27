/** Public domain (CC0) works from the Art Institute of Chicago, built into the page so that it needs no other files. */
import bedroom from './bedroom.jpg?inline';
import bordighera from './bordighera-wide.jpg?inline';
import cliff from './cliff-wide.jpg?inline';
import cotopaxi from './cotopaxi-wide.jpg?inline';
import garden from './garden.jpg?inline';
import jatte from './jatte.jpg?inline';
import kandinsky from './kandinsky.jpg?inline';
import lilies from './lilies-wide.jpg?inline';
import redon from './redon-wide.jpg?inline';
import terrace from './terrace.jpg?inline';
import wave from './wave.jpg?inline';
import wheat from './wheat.jpg?inline';

/** A short blob address, so that the image itself is not repeated in every style attribute. */
const css = (data: string) => {
  const bytes = Uint8Array.from(atob(data.slice(data.indexOf(',') + 1)), (c) => c.charCodeAt(0));
  return `url("${URL.createObjectURL(new Blob([bytes], {type: 'image/jpeg'}))}") center / cover`;
};
const water = css(lilies), boat = css(redon);
export const ALBUMS = [
  {title: 'Water Lilies', artist: 'Claude Monet', art: water}, {title: 'Stacks of Wheat', artist: 'Claude Monet', art: css(wheat)},
  {title: 'La Grande Jatte', artist: 'Georges Seurat', art: css(jatte)}, {title: 'The Poet’s Garden', artist: 'Vincent van Gogh', art: css(garden)},
  {title: 'The Great Wave', artist: 'Katsushika Hokusai', art: css(wave)}, {title: 'The Bedroom', artist: 'Vincent van Gogh', art: css(bedroom)},
  {title: 'Improvisation No. 30', artist: 'Vasily Kandinsky', art: css(kandinsky)}, {title: 'Two Sisters', artist: 'Auguste Renoir', art: css(terrace)},
];
export const walls = {water, boat, cliff: css(cliff), trees: css(bordighera), volcano: css(cotopaxi)};
