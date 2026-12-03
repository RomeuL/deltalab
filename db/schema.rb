# This file is auto-generated from the current state of the database. Instead
# of editing this file, please use the migrations feature of Active Record to
# incrementally modify your database, and then regenerate this schema definition.
#
# This file is the source Rails uses to define your schema when running `bin/rails
# db:schema:load`. When creating a new database, `bin/rails db:schema:load` tends to
# be faster and is potentially less error prone than running all of your
# migrations from scratch. Old migrations may fail to apply correctly if those
# migrations use external dependencies or application code.
#
# It's strongly recommended that you check this file into your version control system.

ActiveRecord::Schema[8.1].define(version: 2026_12_03_000000) do
  # These are extensions that must be enabled in order to support this database
  enable_extension "pg_catalog.plpgsql"

  create_table "alphabet_symbols", force: :cascade do |t|
    t.bigint "automaton_id", null: false
    t.string "value", limit: 1, null: false
    t.index ["automaton_id", "id"], name: "index_alphabet_symbols_on_automaton_id_and_id", unique: true
    t.index ["automaton_id", "value"], name: "index_alphabet_symbols_on_automaton_id_and_value", unique: true
    t.check_constraint "char_length(value::text) = 1 AND value::text <> 'ε'::text", name: "alphabet_symbols_one_character"
  end

  create_table "automata", force: :cascade do |t|
    t.string "name", limit: 80, null: false
    t.string "owner_token", limit: 48, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["owner_token"], name: "index_automata_on_owner_token"
  end

  create_table "states", force: :cascade do |t|
    t.bigint "automaton_id", null: false
    t.string "name", limit: 24, null: false
    t.boolean "initial", default: false, null: false
    t.boolean "final", default: false, null: false
    t.index ["automaton_id", "id"], name: "index_states_on_automaton_id_and_id", unique: true
    t.index ["automaton_id", "name"], name: "index_states_on_automaton_id_and_name", unique: true
    t.index ["automaton_id"], name: "index_states_on_one_initial", unique: true, where: "initial"
  end

  create_table "transitions", force: :cascade do |t|
    t.bigint "automaton_id", null: false
    t.bigint "source_id", null: false
    t.bigint "alphabet_symbol_id", null: false
    t.bigint "destination_id", null: false
    t.index ["automaton_id", "alphabet_symbol_id"], name: "index_transitions_on_automaton_id_and_alphabet_symbol_id"
    t.index ["automaton_id", "destination_id"], name: "index_transitions_on_automaton_id_and_destination_id"
    t.index ["automaton_id", "source_id", "alphabet_symbol_id"], name: "index_transitions_on_deterministic_pair", unique: true
  end

  add_foreign_key "alphabet_symbols", "automata", on_delete: :cascade
  add_foreign_key "states", "automata", on_delete: :cascade
  add_foreign_key "transitions", "alphabet_symbols", column: ["automaton_id", "alphabet_symbol_id"], primary_key: ["automaton_id", "id"], on_delete: :cascade
  add_foreign_key "transitions", "automata", on_delete: :cascade
  add_foreign_key "transitions", "states", column: ["automaton_id", "destination_id"], primary_key: ["automaton_id", "id"], on_delete: :cascade
  add_foreign_key "transitions", "states", column: ["automaton_id", "source_id"], primary_key: ["automaton_id", "id"], on_delete: :cascade
end
