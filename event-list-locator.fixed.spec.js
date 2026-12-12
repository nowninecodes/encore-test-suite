// FIXED VERSION of event-list-locator.spec.js
//
// Root cause of the original failure (Automation Issue, not an app bug):
//   1. The test captured the on-screen tap coordinates of "Late Night Jazz"
//      (event-card-0 at ~540,742) BEFORE booking it out. Once every seat is
//      booked the app correctly re-sorts the event to the bottom of the list
//      as SOLD OUT, so the same coordinates now belong to a different event.
//   2. The UiScrollable scrollIntoView / scrollToBeginning calls over the long
//      list took ~35s+ and the whole test hit mocha's 60s timeout.
//
// Fix:
//   - Re-locate the event by its stable resource-id (event-card-title-evt-17)
//     after the list has re-sorted, instead of reusing stale coordinates.
//   - Give this long end-to-end flow a larger per-test timeout.
//   - Keep the final assertion unchanged: the Event Details screen must show
//     "Late Night Jazz".

const EXPECTED_EVENT_TITLE = "Late Night Jazz";
const EXPECTED_EVENT_ID = "evt-17";
const ALL_SEAT_RESOURCE_IDS = ["seat-A1", "seat-A2", "seat-A3", "seat-A4"];

const byResourceId = (id) => `android=new UiSelector().resourceId("${id}")`;
const byScrollIntoView = (id) =>
  `android=new UiScrollable(new UiSelector().resourceId("event-list").scrollable(true)).scrollIntoView(new UiSelector().resourceId("${id}"))`;

describe("Event List locator drift", function () {
  // Long booking flow + scrolling a long list: 60s was not enough.
  this.timeout(180000);

  it("re-finds the sold-out event by resource-id and opens the right event TC-EVENT-LIST-LOCATOR", async () => {
    const continueButton = await $(byResourceId("continue-as-guest-button"));
    await continueButton.waitForDisplayed({ timeout: 15000 });
    await continueButton.click();

    const eventListScreen = await $(byResourceId("event-list-screen"));
    await eventListScreen.waitForExist({ timeout: 20000 });

    // Step 1: confirm the target event is on the list while it has seats.
    const titleAtCapture = await $(byResourceId(`event-card-title-${EXPECTED_EVENT_ID}`));
    await titleAtCapture.waitForExist({ timeout: 15000 });
    const titleTextAtCapture = await titleAtCapture.getText();
    expect(titleTextAtCapture).toBe(EXPECTED_EVENT_TITLE);

    // Step 2: book every seat on the event through the standard-seat flow.
    await titleAtCapture.click();

    const selectSeatButton = await $(byResourceId("select-seat-button"));
    await selectSeatButton.waitForDisplayed({ timeout: 15000 });
    await selectSeatButton.click();

    for (const seatResourceId of ALL_SEAT_RESOURCE_IDS) {
      const seat = await $(byResourceId(seatResourceId));
      await seat.waitForDisplayed({ timeout: 15000 });
      const seatLabel = (await seat.getAttribute("content-desc")) || "";
      expect(seatLabel).toContain(", standard,");
      await seat.click();
    }

    const postSeatSteps = ["seat-selection-continue-button", "discount-continue-button", "payment-pay-button"];
    for (const resourceId of postSeatSteps) {
      const element = await $(byResourceId(resourceId));
      await element.waitForDisplayed({ timeout: 15000 });
      await element.click();
    }

    const processingIndicator = await $(byResourceId("payment-processing-indicator"));
    await processingIndicator.waitForExist({ timeout: 5000 });
    await processingIndicator.waitForExist({ timeout: 30000, reverse: true });

    const confirmationScreen = await $(byResourceId("confirmation-screen"));
    await confirmationScreen.waitForDisplayed({ timeout: 30000 });

    const doneButton = await $(byResourceId("confirmation-done-button"));
    await doneButton.waitForDisplayed({ timeout: 15000 });
    await doneButton.click();

    // Step 3: the event is now sold out and sorted to the bottom of the list.
    await eventListScreen.waitForExist({ timeout: 20000 });
    const soldOutLabel = await $(byScrollIntoView(`event-card-soldout-${EXPECTED_EVENT_ID}`));
    await soldOutLabel.waitForExist({ timeout: 15000 });
    console.log(`[event-list-locator] confirmed "${EXPECTED_EVENT_TITLE}" sorted to sold-out position`);

    // Step 4 (the fix): the sold-out card is already scrolled into view, so
    // re-find the event by its stable resource-id and tap THAT element. No
    // stale coordinates, no scroll back to the top.
    const reFoundTitle = await $(byResourceId(`event-card-title-${EXPECTED_EVENT_ID}`));
    await reFoundTitle.waitForDisplayed({ timeout: 15000 });
    await reFoundTitle.click();

    const detailsTitle = await $(byResourceId("event-details-title"));
    await detailsTitle.waitForDisplayed({ timeout: 15000 });
    const actualTitle = await detailsTitle.getText();

    console.log(`[event-list-locator] re-found "${EXPECTED_EVENT_ID}" by resource-id -> opened "${actualTitle}"`);
    expect(actualTitle).toBe(EXPECTED_EVENT_TITLE);
  });
});
