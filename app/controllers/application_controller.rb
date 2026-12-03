class ApplicationController < ActionController::Base
  private

  def owner_token
    session[:owner_token] ||= SecureRandom.hex(24)
  end

  def projects
    Automaton.where(owner_token: owner_token)
  end
end
