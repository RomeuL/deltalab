class AutomatonEditsController < ApplicationController
  before_action :load_automaton

  rescue_from ActiveRecord::RecordInvalid do |error|
    redirect_to @automaton, status: :see_other, alert: error.record.errors.first.message
  end

  private

  def load_automaton
    @automaton = projects.find(params[:automaton_id])
  end

  def save_edit(message)
    @automaton.with_lock do
      yield
      @automaton.touch
    end

    redirect_to @automaton, status: :see_other, notice: message
  end
end
