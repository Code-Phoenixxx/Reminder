import { StudyWidgetProps } from './widgetTypes';

export const StudyWidget = {
  updateSnapshot(_props: StudyWidgetProps): void {
    // No-op on web preview.
  },
  reload(): void {
    // No-op on web preview.
  },
};
