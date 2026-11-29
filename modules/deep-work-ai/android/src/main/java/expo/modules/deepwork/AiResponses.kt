package expo.modules.deepwork

import com.google.firebase.ai.annotations.Generable
import com.google.firebase.ai.annotations.Guide
import kotlinx.serialization.Serializable

@Serializable
@Generable(description = "Up to three short example answers to a goal coaching question")
data class CoachSuggestions(@Guide(maxItems = 3) val suggestions: List<String>) {
  companion object
}

@Serializable
@Generable(description = "A concise, editable SMART goal proposal")
data class GoalProposal(
  val title: String,
  val outcome: String,
  val measure: String,
  val feasibility: String,
  val relevance: String,
  val deadline: String,
  @Guide(maxItems = 3) val milestones: List<String>,
  @Guide(maxItems = 3) val tasks: List<String>,
) {
  companion object
}

@Serializable
@Generable(description = "A single task that was actually mentioned in the notes")
data class SuggestedTask(val title: String, val importance: String, val timing: String) {
  companion object
}

@Serializable
@Generable(description = "Actionable tasks extracted from notes")
data class TaskSuggestions(@Guide(maxItems = 6) val tasks: List<SuggestedTask>) {
  companion object
}

@Serializable
@Generable(description = "One focus block for an existing task number")
data class SuggestedBlock(val taskNumber: Int, val startMinute: Int, val minutes: Int) {
  companion object
}

@Serializable
@Generable(description = "A daytime schedule with up to five non-overlapping focus blocks")
data class DayProposal(@Guide(maxItems = 5) val blocks: List<SuggestedBlock>) {
  companion object
}

@Serializable
@Generable(description = "One brief reflection and one realistic next step")
data class ReflectionSuggestion(val insight: String, val nextStep: String) {
  companion object
}
