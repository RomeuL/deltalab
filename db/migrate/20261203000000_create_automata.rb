class CreateAutomata < ActiveRecord::Migration[8.1]
  def change
    create_table :automata do |t|
      t.string :name, null: false, limit: 80
      t.string :owner_token, null: false, limit: 48
      t.timestamps
      t.index :owner_token
    end

    create_table :states do |t|
      t.references :automaton, null: false, foreign_key: { on_delete: :cascade }, index: false
      t.string :name, null: false, limit: 24
      t.boolean :initial, null: false, default: false
      t.boolean :final, null: false, default: false
      t.index %i[automaton_id name], unique: true
      t.index %i[automaton_id id], unique: true
      t.index :automaton_id, where: "initial", unique: true, name: "index_states_on_one_initial"
    end

    create_table :alphabet_symbols do |t|
      t.references :automaton, null: false, foreign_key: { on_delete: :cascade }, index: false
      t.string :value, null: false, limit: 1
      t.index %i[automaton_id value], unique: true
      t.index %i[automaton_id id], unique: true
      t.check_constraint "char_length(value) = 1 AND value <> 'ε'", name: "alphabet_symbols_one_character"
    end

    create_table :transitions do |t|
      t.references :automaton, null: false, foreign_key: { on_delete: :cascade }, index: false
      t.bigint :source_id, null: false
      t.bigint :alphabet_symbol_id, null: false
      t.bigint :destination_id, null: false

      t.index %i[automaton_id source_id alphabet_symbol_id], unique: true, name: "index_transitions_on_deterministic_pair"
      t.index %i[automaton_id destination_id]
      t.index %i[automaton_id alphabet_symbol_id]
    end

    add_foreign_key :transitions, :states, column: %i[automaton_id source_id],
      primary_key: %i[automaton_id id], on_delete: :cascade
    add_foreign_key :transitions, :states, column: %i[automaton_id destination_id],
      primary_key: %i[automaton_id id], on_delete: :cascade
    add_foreign_key :transitions, :alphabet_symbols, column: %i[automaton_id alphabet_symbol_id],
      primary_key: %i[automaton_id id], on_delete: :cascade
  end
end
