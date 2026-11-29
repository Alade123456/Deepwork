import { Action, Copy, Header, Notice, Page, goBack } from '@/components/preview-ui';

export function CalendarReviewScreen() {
  return (
    <Page footer={<Action label="Back to Today" onPress={() => goBack('/today')} />}>
      <Header title="Google Calendar" />
      <Notice title="Calendar publishing is unavailable in this release">
        <Copy>Use your approved focus schedule in Today.</Copy>
      </Notice>
    </Page>
  );
}

export { CalendarReviewScreen as CalendarPublishedScreen };
