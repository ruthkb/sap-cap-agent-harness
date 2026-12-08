sap.ui.define([
	"./BaseController",
	"../model/formatter",
	"sap/ui/model/json/JSONModel",
	"sap/ui/model/Filter",
	"sap/ui/model/FilterOperator",
	"sap/ui/core/Messaging",
	"sap/m/MessageBox",
	"sap/m/MessageToast"
], (BaseController, formatter, JSONModel, Filter, FilterOperator, Messaging, MessageBox, MessageToast) => {
	"use strict";

	const NEW_LOAN_GROUP = "newLoan";

	const emptyNewLoan = () => ({ memberId: "", memberName: "", bookId: "", bookTitle: "" });

	/** Case-insensitive "contains" filter, or no filter for an empty query. */
	const searchFilter = (path, query) =>
		query ? [new Filter({ path, operator: FilterOperator.Contains, value1: query, caseSensitive: false })] : [];

	return BaseController.extend("lending.loans.controller.Loans", {
		formatter,

		onInit() {
			this.setModel(new JSONModel(emptyNewLoan()), "newLoan");
		},

		/* =========================================================== */
		/* New loan dialog                                             */
		/* =========================================================== */

		async onOpenNewLoan() {
			this._newLoanDialog ??= await this.loadFragment({ name: "lending.loans.fragment.NewLoanDialog" });
			this._newLoanDialog.open();
		},

		onCancelNewLoan() {
			this._newLoanDialog.close();
		},

		onNewLoanDialogClosed() {
			this.getModel("newLoan").setData(emptyNewLoan());
		},

		/**
		 * Creates the loan through the table's list binding. The binding uses a deferred
		 * update group, so the POST is sent by submitBatch and a failed POST can be
		 * discarded instead of being retried with the next request.
		 */
		async onConfirmNewLoan() {
			const { memberId, bookId } = this.getModel("newLoan").getData();
			const loans = this.byId("loansTable").getBinding("items");
			const context = loans.create({ member_ID: memberId, book_ID: bookId }, true);

			this._newLoanDialog.setBusy(true);
			await this.getModel().submitBatch(NEW_LOAN_GROUP);
			this._newLoanDialog.setBusy(false);

			if (context.isTransient()) {
				// The backend rejected the loan: show its (translated) message and drop the row.
				this._showLastBackendError();
				await context.delete();
				return;
			}
			this._newLoanDialog.close();
			MessageToast.show(this.getText("loanCreated"));
			loans.refresh();
		},

		/* =========================================================== */
		/* Value helps                                                 */
		/* =========================================================== */

		onMemberValueHelp(event) {
			const query = this.getModel("newLoan").getProperty("/memberId") ? "" : event.getSource().getValue();
			return this._openValueHelp("_memberValueHelp", "lending.loans.fragment.MemberValueHelp", "name", query);
		},

		onBookValueHelp(event) {
			const query = this.getModel("newLoan").getProperty("/bookId") ? "" : event.getSource().getValue();
			return this._openValueHelp("_bookValueHelp", "lending.loans.fragment.BookValueHelp", "title", query);
		},

		/** Typing replaces a picked value: the user must pick again from the value help. */
		onMemberTyped() {
			this.getModel("newLoan").setProperty("/memberId", "");
		},

		onBookTyped() {
			this.getModel("newLoan").setProperty("/bookId", "");
		},

		/** Shared search handler: both value helps filter on their list item's title field. */
		onValueHelpSearch(event) {
			const dialog = event.getSource();
			const field = dialog === this._memberValueHelp ? "name" : "title";
			event.getParameter("itemsBinding").filter(searchFilter(field, event.getParameter("value")));
		},

		onMemberSelected(event) {
			const member = event.getParameter("selectedItem")?.getBindingContext().getObject();
			if (member) {
				this.getModel("newLoan").setProperty("/memberId", member.ID);
				this.getModel("newLoan").setProperty("/memberName", member.name);
			}
		},

		onBookSelected(event) {
			const book = event.getParameter("selectedItem")?.getBindingContext().getObject();
			if (book) {
				this.getModel("newLoan").setProperty("/bookId", book.ID);
				this.getModel("newLoan").setProperty("/bookTitle", book.title);
			}
		},

		/* =========================================================== */
		/* Return                                                      */
		/* =========================================================== */

		async onReturnBook(event) {
			const loan = event.getSource().getBindingContext();
			const action = this.getModel().bindContext("LibraryService.returnBook(...)", loan);
			try {
				await action.invoke();
				MessageToast.show(this.getText("bookReturned", [loan.getProperty("book/title")]));
				this.byId("loansTable").getBinding("items").refresh();
			} catch (error) {
				MessageBox.error(error.message);
			} finally {
				Messaging.removeAllMessages();
			}
		},

		/* =========================================================== */
		/* Internal                                                    */
		/* =========================================================== */

		/**
		 * Opens a value help. When the user typed text instead of picking a value, the
		 * list starts filtered by that text.
		 */
		async _openValueHelp(cacheKey, fragmentName, searchField, query) {
			this[cacheKey] ??= await this.loadFragment({ name: fragmentName });
			this[cacheKey].getBinding("items").filter(searchFilter(searchField, query));
			this[cacheKey].open(query);
		},

		/** Shows the newest error the OData model reported, then clears the message list. */
		_showLastBackendError() {
			const errors = Messaging.getMessageModel().getData().filter((m) => m.getType() === "Error");
			const last = errors[errors.length - 1];
			MessageBox.error(last ? last.getMessage() : this.getText("unexpectedError"));
			Messaging.removeAllMessages();
		}
	});
});
