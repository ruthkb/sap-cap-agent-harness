namespace library;

using {
  cuid,
  managed
} from '@sap/cds/common';

/** A title in the catalog; `available` counts the copies currently on the shelf. */
entity Books : cuid, managed {
  title     : String(111) @mandatory;
  author    : String(111) @mandatory;
  copies    : Integer default 1 @assert.range: [0, 999];
  available : Integer default 1 @assert.range: [0, 999];
}

/** A library member; `maxLoans` caps how many books they may hold at once. */
entity Members : cuid, managed {
  name     : String(111) @mandatory;
  email    : String(255) @mandatory @assert.format: '^[^@\s]+@[^@\s]+\.[^@\s]+$';
  maxLoans : Integer default 3 @assert.range: [1, 10];
  loans    : Association to many Loans
               on loans.member = $self;
}

/** One book lent to one member. A loan is open while `returnedAt` is null. */
entity Loans : cuid, managed {
  book       : Association to Books   @mandatory  @assert.target;
  member     : Association to Members @mandatory  @assert.target;
  loanDate   : Date;
  dueDate    : Date;
  returnedAt : Timestamp;
}
