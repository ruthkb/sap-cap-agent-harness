sap.ui.define([], () => {
	"use strict";

	const DAY_MS = 24 * 60 * 60 * 1000;

	/** Parses an OData Edm.Date ("YYYY-MM-DD") as a UTC day. */
	const toUtcDay = (isoDate) => Date.parse(`${isoDate}T00:00:00Z`);

	const todayUtc = (now) =>
		Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());

	/**
	 * Formatting helpers. Functions that need texts expect the controller as `this`
	 * (bound automatically when referenced as `.formatter.x` in a view).
	 *
	 * Formatters used in bindings take only the bound values: UI5 decides what else is
	 * passed, so a formatter must never rely on extra parameters. The clock is read
	 * through `formatter.now()` instead, which tests replace.
	 */
	const formatter = {
		/** Current time; replaced in tests to get a fixed "today". */
		now() {
			return new Date();
		},

		/**
		 * Whole days from `now` until `dueDate`; negative when the date has passed.
		 * @param {string} dueDate Edm.Date, e.g. "2026-12-22"
		 * @param {Date} now reference time
		 * @returns {number|null} null when there is no due date
		 */
		daysUntil(dueDate, now) {
			if (!dueDate) {
				return null;
			}
			return Math.round((toUtcDay(dueDate) - todayUtc(now)) / DAY_MS);
		},

		/** Value state for a loan's status: overdue is an error, anything else is fine. */
		dueState(isOverdue) {
			return isOverdue ? "Error" : "Success";
		},

		/** "Due in 3 days", "Due today", "5 days overdue". */
		dueText(dueDate) {
			const days = formatter.daysUntil(dueDate, formatter.now());
			if (days === null) {
				return "";
			}
			if (days === 0) {
				return this.getText("dueToday");
			}
			return days > 0
				? this.getText("dueInDays", [days])
				: this.getText("daysOverdue", [-days]);
		}
	};

	return formatter;
});
