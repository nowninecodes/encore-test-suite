// PRD footnote 1: SAVE10 gives 10% off Standard-tier seats ONLY; VIP seats are not discounted.
// Booking: VIP seat A1 ($120) + Standard seat C1 ($65) for "Neon Skyline" (evt-01).
// Expected: A1 stays $120.00, C1 = $58.50, discount = -$6.50, total = USD 178.50.
// If SAVE10 wrongly discounts VIP too, A1 = $108.00 and total = USD 166.50.

const EVENT_RESOURCE_ID = "event-card-evt-01";
const VIP_SEAT = "seat-A1"; // VIP, $120
const STANDARD_SEAT = "seat-C1"; // Standard, $65
const DISCOUNT_CODE = "SAVE10";

const EXPECTED = {
  subtotal: "$185.00",
  vipLine: "$120.00", // VIP must NOT be discounted
  standardLine: "$58.50", // 65 - 10%
  discount: "-$6.50", // 10% of the Standard seat only
  total: "USD 178.50",
};

const byResourceId = (id) => `android=new UiSelector().resourceId("${id}")`;

const tapWhenDisplayed = async (resourceId) => {
  const element = await $(byResourceId(resourceId));
  await element.waitForDisplayed({ timeout: 15000 });
  await element.click();
};

describe("Discount code SAVE10 on a mixed VIP + Standard booking", () => {
  it("discounts only the Standard seat and leaves the VIP seat at full price TC-108", async () => {
    await tapWhenDisplayed("continue-as-guest-button");

    const eventListScreen = await $(byResourceId("event-list-screen"));
    await eventListScreen.waitForExist({ timeout: 20000 });
    const eventCard = await $(
      `android=new UiScrollable(new UiSelector().resourceId("event-list").scrollable(true)).scrollIntoView(new UiSelector().resourceId("${EVENT_RESOURCE_ID}"))`
    );
    await eventCard.waitForExist({ timeout: 20000 });
    await eventCard.click();

    await tapWhenDisplayed("select-seat-button");
    await tapWhenDisplayed(VIP_SEAT);
    await tapWhenDisplayed(STANDARD_SEAT);

    const selectionTotal = await $(byResourceId("seat-selection-summary"));
    await selectionTotal.waitForDisplayed({ timeout: 10000 });
    await expect(selectionTotal).toHaveText("2 seats selected");

    await tapWhenDisplayed("seat-selection-continue-button");

    const discountInput = await $(byResourceId("discount-input"));
    await discountInput.waitForDisplayed({ timeout: 15000 });
    await discountInput.setValue(DISCOUNT_CODE);
    await tapWhenDisplayed("discount-apply-button");

    const removeButton = await $(byResourceId("discount-remove-button"));
    await removeButton.waitForDisplayed({ timeout: 10000 });
    await tapWhenDisplayed("discount-continue-button");

    // Payment review: check each line against the SAVE10 rule
    const subtotal = await $(byResourceId("payment-subtotal"));
    await subtotal.waitForDisplayed({ timeout: 15000 });
    await expect(subtotal).toHaveText(EXPECTED.subtotal);

    const vipLine = await $(byResourceId("payment-line-price-A1"));
    await expect(vipLine).toHaveText(EXPECTED.vipLine);

    const standardLine = await $(byResourceId("payment-line-price-C1"));
    await expect(standardLine).toHaveText(EXPECTED.standardLine);

    const discountAmount = await $(byResourceId("payment-discount-amount"));
    await expect(discountAmount).toHaveText(EXPECTED.discount);

    const total = await $(byResourceId("payment-total"));
    await expect(total).toHaveText(EXPECTED.total);
  });
});
