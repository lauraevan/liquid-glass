import type {ComponentProps} from 'react';
import {
  AppWindowIcon as AppWindow_, BellIcon as Bell_, CalendarDotsIcon as CalendarDots_, ChatTeardropIcon as ChatTeardrop_, CirclesThreeIcon as CirclesThree_, ClockIcon as Clock_, ColumnsIcon as Columns_, CursorClickIcon as CursorClick_, DeviceMobileIcon as DeviceMobile_, DotsThreeCircleIcon as DotsThreeCircle_, DropIcon as Drop_, EraserIcon as Eraser_, FadersIcon as Faders_, FlagIcon as Flag_, GaugeIcon as Gauge_, HeadphonesIcon as Headphones_, HighlighterIcon as Highlighter_, KeyboardIcon as Keyboard_, LaptopIcon as Laptop_, ListBulletsIcon as ListBullets_, LockKeyIcon as LockKey_, MusicNotesIcon as MusicNotes_, PaletteIcon as Palette_, PencilSimpleIcon as PencilSimple_, PlusMinusIcon as PlusMinus_, PushPinIcon as PushPin_, QuotesIcon as Quotes_, RectangleIcon as Rectangle_, SlideshowIcon as Slideshow_, SparkleIcon as Sparkle_, SquareSplitVerticalIcon as SquareSplitVertical_, SquaresFourIcon as SquaresFour_, TabsIcon as Tabs_, TextboxIcon as Textbox_, ToggleRightIcon as ToggleRight_, TrashIcon as Trash_, TrayIcon as Tray_, UserCircleIcon as UserCircle_, WarningIcon as Warning_, WatchIcon as Watch_,
} from '@phosphor-icons/react';

/** Solid glyphs for coloured tiles, where iOS never uses outlines. */
const solid = (I: typeof AppWindow_) => (p: ComponentProps<typeof I>) => <I size="1em" weight="fill" {...p} />;
export const AppWindow = solid(AppWindow_);
export const Bell = solid(Bell_);
export const CalendarDots = solid(CalendarDots_);
export const ChatTeardrop = solid(ChatTeardrop_);
export const CirclesThree = solid(CirclesThree_);
export const Clock = solid(Clock_);
export const Columns = solid(Columns_);
export const CursorClick = solid(CursorClick_);
export const DeviceMobile = solid(DeviceMobile_);
export const DotsThreeCircle = solid(DotsThreeCircle_);
export const Drop = solid(Drop_);
export const Eraser = solid(Eraser_);
export const Faders = solid(Faders_);
export const Flag = solid(Flag_);
export const Gauge = solid(Gauge_);
export const Headphones = solid(Headphones_);
export const Highlighter = solid(Highlighter_);
export const Keyboard = solid(Keyboard_);
export const Laptop = solid(Laptop_);
export const ListBullets = solid(ListBullets_);
export const LockKey = solid(LockKey_);
export const MusicNotes = solid(MusicNotes_);
export const Palette = solid(Palette_);
export const PencilSimple = solid(PencilSimple_);
export const PlusMinus = solid(PlusMinus_);
export const PushPin = solid(PushPin_);
export const Quotes = solid(Quotes_);
export const Rectangle = solid(Rectangle_);
export const Slideshow = solid(Slideshow_);
export const Sparkle = solid(Sparkle_);
export const SquareSplitVertical = solid(SquareSplitVertical_);
export const SquaresFour = solid(SquaresFour_);
export const Tabs = solid(Tabs_);
export const Textbox = solid(Textbox_);
export const ToggleRight = solid(ToggleRight_);
export const Trash = solid(Trash_);
export const Tray = solid(Tray_);
export const UserCircle = solid(UserCircle_);
export const Warning = solid(Warning_);
export const Watch = solid(Watch_);
