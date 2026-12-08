sap.ui.define(() => {
	"use strict";

	return {
		name: "QUnit test suite for lending.loans",
		defaults: {
			page: "ui5://test-resources/lending/loans/Test.qunit.html?testsuite={suite}&test={name}",
			qunit: {
				version: 2
			},
			ui5: {
				theme: "sap_horizon"
			},
			loader: {
				paths: {
					"lending/loans": "../"
				}
			}
		},
		tests: {
			"unit/model/formatter": {
				title: "Unit tests for lending.loans formatter"
			}
		}
	};
});
