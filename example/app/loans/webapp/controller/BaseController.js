sap.ui.define(["sap/ui/core/mvc/Controller"], (Controller) => {
	"use strict";

	/**
	 * Shared helpers for all controllers of the app. Keep it small: only what at least
	 * two controllers need.
	 */
	return Controller.extend("lending.loans.controller.BaseController", {
		/** @returns {sap.ui.model.Model} the named model of the view, or the component's */
		getModel(name) {
			return this.getView().getModel(name) || this.getOwnerComponent().getModel(name);
		},

		setModel(model, name) {
			this.getView().setModel(model, name);
			return this;
		},

		/** @returns {sap.base.i18n.ResourceBundle} the app's i18n bundle */
		getResourceBundle() {
			return this.getOwnerComponent().getModel("i18n").getResourceBundle();
		},

		/** Shortcut for a translated text with optional placeholders. */
		getText(key, args) {
			return this.getResourceBundle().getText(key, args);
		}
	});
});
