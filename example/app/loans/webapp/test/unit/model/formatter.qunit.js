sap.ui.define(["lending/loans/model/formatter"], (formatter) => {
	"use strict";

	// A fixed "now" keeps the tests independent of the day they run.
	const NOW = new Date("2026-03-10T15:45:00Z");

	/** Stands in for the controller that formatters receive as `this`. */
	const controllerStub = {
		getText: (key, args = []) => `${key}:${args.join(",")}`
	};

	QUnit.module("formatter.daysUntil");

	QUnit.test("counts whole days, ignoring the time of day", (assert) => {
		assert.strictEqual(formatter.daysUntil("2026-03-24", NOW), 14, "two weeks ahead");
		assert.strictEqual(formatter.daysUntil("2026-03-10", NOW), 0, "same day");
		assert.strictEqual(formatter.daysUntil("2026-03-05", NOW), -5, "five days ago");
	});

	QUnit.test("returns null without a due date", (assert) => {
		assert.strictEqual(formatter.daysUntil(null, NOW), null);
		assert.strictEqual(formatter.daysUntil("", NOW), null);
	});

	QUnit.module("formatter.dueState");

	QUnit.test("marks overdue loans as errors", (assert) => {
		assert.strictEqual(formatter.dueState(true), "Error");
		assert.strictEqual(formatter.dueState(false), "Success");
		assert.strictEqual(formatter.dueState(null), "Success", "unknown is not overdue");
	});

	QUnit.module("formatter.dueText", {
		beforeEach() {
			this.realNow = formatter.now;
			formatter.now = () => NOW;
		},
		afterEach() {
			formatter.now = this.realNow;
		}
	});

	QUnit.test("picks the text for future, today and past due dates", (assert) => {
		const dueText = formatter.dueText.bind(controllerStub);
		assert.strictEqual(dueText("2026-03-13"), "dueInDays:3");
		assert.strictEqual(dueText("2026-03-10"), "dueToday:");
		assert.strictEqual(dueText("2026-03-01"), "daysOverdue:9");
		assert.strictEqual(dueText(null), "");
	});

	QUnit.test("ignores extra arguments passed by the binding", (assert) => {
		const dueText = formatter.dueText.bind(controllerStub);
		assert.strictEqual(dueText("2026-03-13", "unexpected", 42), "dueInDays:3");
	});
});
