using {library as db} from '../db/schema';

/**
 * Lending desk API: browse books and members, lend a book, return it.
 * Spec: specs/001-lend-and-return-books
 */
service LibraryService @(path: '/odata/v4/library') {

  @readonly
  entity Books   as projection on db.Books;

  @readonly
  entity Members as projection on db.Members;

  // Loans are created and returned, never edited or deleted by clients.
  @Capabilities: {
    UpdateRestrictions.Updatable: false,
    DeleteRestrictions.Deletable: false
  }
  entity Loans   as
    projection on db.Loans {
      *,
      virtual null as isOverdue : Boolean
    }
    actions {
      /** Marks the loan as returned and puts the copy back on the shelf. */
      action returnBook() returns Loans;
    };

  // Set by the server, ignored on input.
  annotate Loans with {
    loanDate   @readonly;
    dueDate    @readonly;
    returnedAt @readonly;
  };
}
