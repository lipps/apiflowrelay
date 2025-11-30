db = db.getSiblingDB('ultrathink');

db.createCollection('users');
db.createCollection('apikeys');
db.createCollection('orders');
db.createCollection('cards');
db.createCollection('upstreamproviders');
db.createCollection('usagelogs');
db.createCollection('tickets');

print('Database and collections initialized successfully');
